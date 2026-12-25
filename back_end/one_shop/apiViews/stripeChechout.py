
import json
import logging

import stripe

from django.conf import settings
from django.db import transaction, IntegrityError
from django.utils import timezone

from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny

from ..models import Orders, StripeWebhookEvent
from ..serializer import OrderSerializer
from ..services.stripe_service import (
    to_stripe_amount,
    from_stripe_amount,
    get_payment_method_type,
)
from ..services.notifications import send_payment_notification
from ..services.email_service import send_order_confirmation_email


logger = logging.getLogger(__name__)

STRIPE_WEBHOOK_SECRET = settings.STRIPE_WEBHOOK_SECRET


# ==========================================
# CREATE PAYMENT INTENT
# ==========================================

class CreatePaymentIntentView(APIView):
    """
    Creates a PaymentIntent with tax calculation.
    """

    def post(self, request, *args, **kwargs):
        try:
            data = request.data
            currency = data.get("currency", "usd")
            items = data.get("ordered_items", [])
            locale = data.get("locale", "auto")

            intent = stripe.PaymentIntent.create(
                amount=data.get("total_price"),
                metadata=data,
                currency=currency,
                receipt_email=data["email"],
                automatic_payment_methods={"enabled": True},
            )

            return Response(
                {
                    "clientSecret": intent["client_secret"],
                    "dpmCheckerLink": (
                        "https://dashboard.stripe.com/settings/"
                        f"payment_methods/review?transaction_id={intent['id']}"
                    ),
                },
                status=status.HTTP_200_OK,
            )

        except Exception as e:
            return Response(
                {"error": str(e)},
                status=status.HTTP_403_FORBIDDEN,
            )


# ==========================================
# STRIPE WEBHOOK
# ==========================================

class StripeWebhookView(APIView):

    authentication_classes = []
    permission_classes = [AllowAny]

    # ==========================================
    # WEBHOOK ENTRY POINT
    # ==========================================

    def post(self, request, *args, **kwargs):

        payload = request.body
        sig_header = request.META.get("HTTP_STRIPE_SIGNATURE")
        endpoint_secret = (STRIPE_WEBHOOK_SECRET or "").strip()

        # ==========================================
        # CHECK WEBHOOK CONFIGURATION
        # ==========================================

        if not endpoint_secret:

            logger.error("Stripe webhook secret is missing.")

            return Response(
                {"success": False, "error": "Missing webhook secret."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        if not sig_header:

            logger.error("Stripe signature header is missing.")

            return Response(
                {"success": False, "error": "Missing signature."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # ==========================================
        # VERIFY STRIPE SIGNATURE
        # ==========================================

        try:

            event = stripe.Webhook.construct_event(
                payload=payload,
                sig_header=sig_header,
                secret=endpoint_secret,
            )

        except stripe.SignatureVerificationError as e:

            logger.exception(
                "STRIPE SIGNATURE ERROR: %s",
                str(e),
            )

            logger.error(
                "Webhook diagnostics: secret_loaded=%s, "
                "secret_length=%s, signature_present=%s, "
                "payload_length=%s",
                bool(endpoint_secret),
                len(endpoint_secret),
                bool(sig_header),
                len(payload),
            )

            return Response(
                {
                    "success": False,
                    "error": "Invalid Stripe webhook signature.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        except ValueError as e:

            logger.error(
                "STRIPE PAYLOAD ERROR: %s",
                str(e),
            )

            return Response(
                {"success": False, "error": "Invalid payload."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # ==========================================
        # VERIFY ENVIRONMENT
        # ==========================================

        if event["livemode"] != settings.STRIPE_LIVE_MODE:

            logger.error("Stripe webhook environment mismatch.")

            return Response(
                {"success": False, "error": "Environment mismatch."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        event_id = event["id"]
        event_type = event["type"]
        event_data = event["data"]["object"]

        logger.info(
            "Stripe webhook received: %s | Event ID: %s",
            event_type,
            event_id,
        )

        # ==========================================
        # SUPPORTED EVENTS
        # ==========================================

        supported_events = {
            "payment_intent.succeeded",
            "payment_intent.payment_failed",
            "payment_intent.canceled",
            "payment_intent.processing",
        }

        if event_type not in supported_events:

            logger.info(
                "Unhandled Stripe event: %s",
                event_type,
            )

            return Response(
                {"success": True},
                status=status.HTTP_200_OK,
            )

        # ==========================================
        # PROCESS EVENT ONCE
        # ==========================================

        try:

            # Only newly paid orders should receive a customer email.
            send_customer_confirmation = False

            with transaction.atomic():

                StripeWebhookEvent.objects.create(
                    stripe_event_id=event_id,
                    event_type=event_type,
                )

                # ==========================================
                # PAYMENT SUCCEEDED
                # ==========================================

                if event_type == "payment_intent.succeeded":

                    send_customer_confirmation = (
                        self.handle_payment_succeeded(event_data)
                    )

                # ==========================================
                # PAYMENT FAILED
                # ==========================================

                elif event_type == "payment_intent.payment_failed":

                    self.handle_payment_failed(event_data)

                # ==========================================
                # PAYMENT CANCELLED
                # ==========================================

                elif event_type == "payment_intent.canceled":

                    self.handle_payment_cancelled(event_data)

                # ==========================================
                # PAYMENT PROCESSING
                # ==========================================

                elif event_type == "payment_intent.processing":

                    self.handle_payment_processing(event_data)

                # ==========================================
                # GET UPDATED ORDER
                # ==========================================

                order = Orders.objects.filter(
                    stripe_payment_intent_id=event_data["id"]
                ).first()

                # ==========================================
                # EXISTING INTERNAL PAYMENT NOTIFICATION
                # ==========================================

                transaction.on_commit(
                    lambda event_type=event_type,
                           event_data=event_data,
                           order=order: send_payment_notification(
                               event_type=event_type,
                               payment_intent=event_data,
                               order=order,
                           )
                )

                # ==========================================
                # CUSTOMER ORDER CONFIRMATION
                # ==========================================

                if send_customer_confirmation and order:

                    transaction.on_commit(
                        lambda order_id=order.id: (
                            send_order_confirmation_email(order_id)
                        )
                    )

            logger.info(
                "Stripe event successfully processed: %s",
                event_id,
            )

        # ==========================================
        # DUPLICATE EVENT
        # ==========================================

        except IntegrityError:

            if StripeWebhookEvent.objects.filter(
                stripe_event_id=event_id
            ).exists():

                logger.info(
                    "Duplicate Stripe event ignored: %s",
                    event_id,
                )

                return Response(
                    {
                        "success": True,
                        "duplicate": True,
                    },
                    status=status.HTTP_200_OK,
                )

            logger.exception(
                "Database integrity error processing Stripe event: %s",
                event_id,
            )

            return Response(
                {"success": False},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        # ==========================================
        # OTHER PROCESSING ERRORS
        # ==========================================

        except Exception:

            logger.exception(
                "Stripe event processing failed: %s",
                event_id,
            )

            return Response(
                {"success": False},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        return Response(
            {"success": True},
            status=status.HTTP_200_OK,
        )

    # ==========================================
    # PAYMENT SUCCEEDED
    # ==========================================

    def handle_payment_succeeded(self, payment_intent):

        payment_intent_id = payment_intent["id"]

        if payment_intent["status"] != "succeeded":

            raise ValueError("PaymentIntent has not succeeded.")

        metadata = dict(
            payment_intent.get("metadata") or {}
        )

        order_id = metadata.get("order_id")

        # Existing payments created using the old system
        if not order_id:

            return self.handle_legacy_payment(
                payment_intent
            )

        # Retrieve payment method type using PaymentIntent ID
        payment_method_type = get_payment_method_type(
            payment_intent_id
        )

        with transaction.atomic():

            order = Orders.objects.select_for_update().get(
                id=order_id
            )

            # Verify PaymentIntent ownership
            if order.stripe_payment_intent_id != payment_intent_id:

                raise ValueError(
                    "PaymentIntent does not match order."
                )

            # Verify payment provider
            if order.payment_provider != "stripe":

                raise ValueError("Invalid payment provider.")

            # Verify currency
            if order.currency.lower() != payment_intent["currency"].lower():

                raise ValueError("Payment currency mismatch.")

            # Verify expected amount
            expected_amount = to_stripe_amount(
                order.total_price,
                order.currency,
            )

            if payment_intent["amount_received"] != expected_amount:

                raise ValueError("Payment amount mismatch.")

            # Prevent duplicate payment updates and emails
            if order.payment_status in ["paid", "refunded"]:

                return False

            if order.order_status == "cancelled":

                raise ValueError(
                    "Payment received for a cancelled order."
                )

            order.payment_status = "paid"

            if order.order_status == "pending":

                order.order_status = "processing"

            order.payment_method = (
                payment_method_type or "stripe"
            )

            order.stripe_payment_method_id = (
                payment_intent.get("payment_method")
            )

            order.stripe_charge_id = (
                payment_intent.get("latest_charge")
            )

            order.paid_at = timezone.now()

            order.save(
                update_fields=[
                    "payment_status",
                    "order_status",
                    "payment_method",
                    "stripe_payment_method_id",
                    "stripe_charge_id",
                    "paid_at",
                    "updated_at",
                ]
            )

            logger.info(
                "Order %s successfully paid.",
                order.id,
            )

            return True

    # ==========================================
    # LEGACY PAYMENT SUPPORT
    # ==========================================

    def handle_legacy_payment(self, payment_intent):

        payment_intent_id = payment_intent["id"]

        if Orders.objects.filter(
            stripe_payment_intent_id=payment_intent_id
        ).exists():

            return False

        metadata = dict(
            payment_intent.get("metadata") or {}
        )

        currency = payment_intent["currency"].lower()

        total_price = from_stripe_amount(
            payment_intent["amount_received"],
            currency,
        )

        if total_price <= 0:

            raise ValueError("Invalid legacy payment amount.")

        ordered_items = metadata.get(
            "ordered_items",
            "[]",
        )

        if isinstance(ordered_items, str):

            ordered_items = json.loads(ordered_items)

        payment_method_type = get_payment_method_type(
            payment_intent_id
        )

        # ==========================================
        # CUSTOMER INFORMATION
        # ==========================================

        first_name = metadata.get(
            "first_name",
            "",
        ).strip()

        last_name = metadata.get(
            "last_name",
            "",
        ).strip()

        client_name = f"{first_name} {last_name}".strip()

        client_email = metadata.get(
            "email",
            "",
        ).strip()

        client_phone_number = (
            metadata.get("phone_number")
            or metadata.get("phoneNumber")
            or ""
        )

        client_country = metadata.get(
            "country",
            "",
        )

        client_city = metadata.get(
            "city",
            "",
        )

        if not client_name:

            client_name = "Unknown customer"

        if not client_email:

            raise ValueError(
                "Legacy Stripe payment is missing customer email metadata."
            )

        # ==========================================
        # ADDRESS INFORMATION
        # ==========================================

        address = {
            "first_name": first_name,
            "last_name": last_name,
            "email": client_email,
            "phone_number": client_phone_number,
            "address1": metadata.get("address1", ""),
            "address2": metadata.get("address2", ""),
            "city": client_city,
            "state": metadata.get("state", ""),
            "country": client_country,
            "zipcode": metadata.get("zipcode", ""),
        }

        serializer = OrderSerializer(
            data={
                "address": address,
                "ordered_items": ordered_items,
                "shipping_method": metadata.get(
                    "shipping_method",
                    "",
                ),
            }
        )

        serializer.is_valid(
            raise_exception=True
        )

        # ==========================================
        # CREATE LEGACY ORDER
        # ==========================================

        try:

            with transaction.atomic():

                order = serializer.save(

                    client_name=client_name,
                    client_email=client_email,
                    client_phone_number=client_phone_number,
                    client_country=client_country,
                    client_city=client_city,

                    total_price=total_price,

                    shipping_price=metadata.get(
                        "shipping_price",
                        "0",
                    ),

                    delivery_time=metadata.get(
                        "delivery_time",
                        "",
                    ),

                    currency=currency,

                    payment_provider="stripe",

                    payment_method=(
                        payment_method_type or "stripe"
                    ),

                    payment_status="paid",

                    # Legacy payments require manual review
                    order_status="pending",

                    stripe_payment_intent_id=payment_intent_id,

                    stripe_payment_method_id=payment_intent.get(
                        "payment_method"
                    ),

                    stripe_charge_id=payment_intent.get(
                        "latest_charge"
                    ),

                    paid_at=timezone.now(),
                )

                logger.warning(
                    "Legacy paid order %s requires review.",
                    order.id,
                )

            return True

        except IntegrityError:

            # Handle simultaneous order creation
            if Orders.objects.filter(
                stripe_payment_intent_id=payment_intent_id
            ).exists():

                return False

            raise

    # ==========================================
    # PAYMENT FAILED
    # ==========================================

    def handle_payment_failed(self, payment_intent):

        with transaction.atomic():

            order = (
                Orders.objects.select_for_update()
                .filter(
                    stripe_payment_intent_id=payment_intent["id"]
                )
                .first()
            )

            if not order:
                return

            if order.payment_status in ["paid", "refunded"]:
                return

            if order.order_status == "cancelled":
                return

            order.payment_status = "failed"

            order.save(
                update_fields=[
                    "payment_status",
                    "updated_at",
                ]
            )

    # ==========================================
    # PAYMENT PROCESSING
    # ==========================================

    def handle_payment_processing(self, payment_intent):

        with transaction.atomic():

            order = (
                Orders.objects.select_for_update()
                .filter(
                    stripe_payment_intent_id=payment_intent["id"]
                )
                .first()
            )

            if not order:
                return

            if order.payment_status in ["paid", "refunded"]:
                return

            if order.order_status == "cancelled":
                return

            order.payment_status = "pending"

            order.save(
                update_fields=[
                    "payment_status",
                    "updated_at",
                ]
            )

    # ==========================================
    # PAYMENT CANCELLED
    # ==========================================

    def handle_payment_cancelled(self, payment_intent):

        with transaction.atomic():

            order = (
                Orders.objects.select_for_update()
                .filter(
                    stripe_payment_intent_id=payment_intent["id"]
                )
                .first()
            )

            if not order:
                return

            if order.payment_status in ["paid", "refunded"]:
                return

            order.payment_status = "failed"
            order.order_status = "cancelled"

            order.save(
                update_fields=[
                    "payment_status",
                    "order_status",
                    "updated_at",
                ]
            )
