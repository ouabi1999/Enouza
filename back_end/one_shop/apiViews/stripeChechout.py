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

from ..models import Orders
from ..serializer import (
    OrderSerializer,
    CheckoutSerializer,
)

from ..services.stripe_service import (
    create_payment_intent,
    to_stripe_amount,
    from_stripe_amount,
    get_payment_method_type,
)


logger = logging.getLogger(__name__)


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
            items = data.get('ordered_items', [])
            locale = data.get("locale", "auto")

            # Calculate total order amount including tax
            
            # Create the PaymentIntent
            intent = stripe.PaymentIntent.create(
                amount=data.get('total_price'),
                metadata = data,
                currency= currency,
                receipt_email =  data["email"],
                automatic_payment_methods={'enabled': True},
               
            )
            
            
            return Response({
                'clientSecret': intent['client_secret'],
                # Link for demo purposes only
                'dpmCheckerLink': f'https://dashboard.stripe.com/settings/payment_methods/review?transaction_id={intent["id"]}',
            }, status=status.HTTP_200_OK)
        
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_403_FORBIDDEN)


# ==========================================
# STRIPE WEBHOOK
# ==========================================

class StripeWebhookView(APIView):

    authentication_classes = []

    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):

        payload = request.body

        sig_header = request.headers.get(
            "Stripe-Signature"
        )

        endpoint_secret = settings.STRIPE_WEBHOOK_SECRET

        if not endpoint_secret:

            logger.error(
                "Stripe webhook secret is missing."
            )

            return Response(
                {"success": False},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        if not sig_header:

            return Response(
                {
                    "success": False,
                    "error": "Missing signature."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # ==========================================
        # VERIFY SIGNATURE
        # ==========================================

        try:

            event = stripe.Webhook.construct_event(
                payload,
                sig_header,
                endpoint_secret
            )

        except ValueError:

            logger.warning(
                "Invalid Stripe webhook payload."
            )

            return Response(
                {"success": False},
                status=status.HTTP_400_BAD_REQUEST
            )

        except stripe.SignatureVerificationError:

            logger.warning(
                "Invalid Stripe webhook signature."
            )

            return Response(
                {"success": False},
                status=status.HTTP_400_BAD_REQUEST
            )

        # ==========================================
        # VERIFY ENVIRONMENT
        # ==========================================

        if event["livemode"] != settings.STRIPE_LIVE_MODE:

            logger.error(
                "Stripe webhook environment mismatch."
            )

            return Response(
                {"success": False},
                status=status.HTTP_400_BAD_REQUEST
            )

        event_type = event["type"]

        event_data = event["data"]["object"]

        # ==========================================
        # PROCESS EVENT
        # ==========================================

        try:

            if event_type == "payment_intent.succeeded":

                self.handle_payment_succeeded(
                    event_data
                )

            elif event_type == "payment_intent.payment_failed":

                self.handle_payment_failed(
                    event_data
                )

            elif event_type == "payment_intent.canceled":

                self.handle_payment_cancelled(
                    event_data
                )

            elif event_type == "payment_intent.processing":

                self.handle_payment_processing(
                    event_data
                )

            else:

                logger.info(
                    "Unhandled Stripe event: %s",
                    event_type
                )

        except Exception:

            logger.exception(
                "Stripe event processing failed: %s",
                event["id"]
            )

            return Response(
                {"success": False},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        return Response(
            {"success": True},
            status=status.HTTP_200_OK
        )

    # ==========================================
    # PAYMENT SUCCEEDED
    # ==========================================

    def handle_payment_succeeded(self, payment_intent):

        payment_intent_id = payment_intent["id"]

        if payment_intent["status"] != "succeeded":

            raise ValueError(
                "PaymentIntent has not succeeded."
            )

        metadata = dict(
            payment_intent.get("metadata") or {}
        )

        order_id = metadata.get("order_id")

        # Existing payments created using the old system
        if not order_id:

            return self.handle_legacy_payment(
                payment_intent
            )

        payment_method_type = get_payment_method_type(
            payment_intent
        )

        with transaction.atomic():

            order = Orders.objects.select_for_update().get(
                id=order_id
            )

            # Verify PaymentIntent ownership
            if (
                order.stripe_payment_intent_id
                != payment_intent_id
            ):

                raise ValueError(
                    "PaymentIntent does not match order."
                )

            # Verify payment provider
            if order.payment_provider != "stripe":

                raise ValueError(
                    "Invalid payment provider."
                )

            # Verify currency
            if (
                order.currency.lower()
                != payment_intent["currency"].lower()
            ):

                raise ValueError(
                    "Payment currency mismatch."
                )

            # Verify expected amount
            expected_amount = to_stripe_amount(
                order.total_price,
                order.currency
            )

            if (
                payment_intent["amount_received"]
                != expected_amount
            ):

                raise ValueError(
                    "Payment amount mismatch."
                )

            # Prevent duplicate processing
            if order.payment_status in [
                "paid",
                "refunded"
            ]:

                return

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
                order.id
            )

    # ==========================================
    # LEGACY PAYMENT SUPPORT
    # ==========================================

    def handle_legacy_payment(self, payment_intent):

        payment_intent_id = payment_intent["id"]

        if Orders.objects.filter(
            stripe_payment_intent_id=payment_intent_id
        ).exists():

            return

        metadata = dict(
            payment_intent.get("metadata") or {}
        )

        currency = payment_intent["currency"].lower()

        total_price = from_stripe_amount(
            payment_intent["amount_received"],
            currency
        )

        if total_price <= 0:

            raise ValueError(
                "Invalid legacy payment amount."
            )

        ordered_items = metadata.get(
            "ordered_items",
            "[]"
        )

        if isinstance(ordered_items, str):

            ordered_items = json.loads(
                ordered_items
            )

        payment_method_type = get_payment_method_type(
            payment_intent
        )

        address = {
            "first_name": metadata.get("first_name", ""),
            "last_name": metadata.get("last_name", ""),
            "email": metadata.get("email", ""),
            "phone_number": metadata.get(
                "phone_number",
                metadata.get("phoneNumber", "")
            ),
            "address1": metadata.get("address1", ""),
            "address2": metadata.get("address2", ""),
            "city": metadata.get("city", ""),
            "state": metadata.get("state", ""),
            "country": metadata.get("country", ""),
            "zipcode": metadata.get("zipcode", ""),
        }

        serializer = OrderSerializer(
            data={
                "address": address,
                "ordered_items": ordered_items,
                "shipping_method": metadata.get(
                    "shipping_method",
                    ""
                ),
            }
        )

        serializer.is_valid(
            raise_exception=True
        )

        try:

            with transaction.atomic():

                order = serializer.save(

                    total_price=total_price,

                    shipping_price=metadata.get(
                        "shipping_price",
                        "0"
                    ),

                    delivery_time=metadata.get(
                        "delivery_time",
                        ""
                    ),

                    currency=currency,

                    payment_provider="stripe",

                    payment_method=(
                        payment_method_type or "stripe"
                    ),

                    payment_status="paid",

                    # Legacy prices were not independently
                    # validated. Keep pending for manual review.
                    order_status="pending",

                    stripe_payment_intent_id=payment_intent_id,

                    stripe_payment_method_id=payment_intent.get(
                        "payment_method"
                    ),

                    stripe_charge_id=payment_intent.get(
                        "latest_charge"
                    ),

                    paid_at=timezone.now()
                )

                logger.warning(
                    "Legacy paid order %s requires review.",
                    order.id
                )

        except IntegrityError:

            # Handle simultaneous webhook deliveries.
            if Orders.objects.filter(
                stripe_payment_intent_id=payment_intent_id
            ).exists():

                return

            raise

    # ==========================================
    # PAYMENT FAILED
    # ==========================================

    def handle_payment_failed(self, payment_intent):

        with transaction.atomic():

            order = Orders.objects.select_for_update().filter(
                stripe_payment_intent_id=payment_intent["id"]
            ).first()

            if not order:
                return

            if order.payment_status in [
                "paid",
                "refunded"
            ]:

                return

            if order.order_status == "cancelled":
                return

            order.payment_status = "failed"

            order.save(
                update_fields=[
                    "payment_status",
                    "updated_at"
                ]
            )

    # ==========================================
    # PAYMENT PROCESSING
    # ==========================================

    def handle_payment_processing(self, payment_intent):

        with transaction.atomic():

            order = Orders.objects.select_for_update().filter(
                stripe_payment_intent_id=payment_intent["id"]
            ).first()

            if not order:
                return

            if order.payment_status in [
                "paid",
                "refunded"
            ]:

                return

            if order.order_status == "cancelled":
                return

            order.payment_status = "pending"

            order.save(
                update_fields=[
                    "payment_status",
                    "updated_at"
                ]
            )

    # ==========================================
    # PAYMENT CANCELLED
    # ==========================================

    def handle_payment_cancelled(self, payment_intent):

        with transaction.atomic():

            order = Orders.objects.select_for_update().filter(
                stripe_payment_intent_id=payment_intent["id"]
            ).first()

            if not order:
                return

            if order.payment_status in [
                "paid",
                "refunded"
            ]:

                return

            order.payment_status = "failed"

            order.order_status = "cancelled"

            order.save(
                update_fields=[
                    "payment_status",
                    "order_status",
                    "updated_at"
                ]
            )