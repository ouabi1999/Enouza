
import logging

from django.conf import settings
from django.core.mail import send_mail

logger = logging.getLogger(__name__)


def send_payment_notification(event_type, payment_intent, order=None):
    """
    Send an internal email notification for a Stripe payment event.

    Returns:
        True  -> email successfully sent
        False -> email was not sent
    """

    recipient = getattr(
        settings,
        "ORDER_NOTIFICATION_EMAIL",
        None,
    )

    if not recipient:
        logger.error(
            "Payment notification failed: ORDER_NOTIFICATION_EMAIL is missing."
        )
        return False

    try:
        # Support both Stripe PaymentIntent objects and dictionaries.
        metadata = dict(
            payment_intent.get("metadata") or {}
        )

        payment_intent_id = payment_intent.get("id")
        payment_status = payment_intent.get("status")

        customer_name = (
            getattr(order, "client_name", None)
            or (
                f"{metadata.get('first_name', '')} "
                f"{metadata.get('last_name', '')}"
            ).strip()
            or "Unknown customer"
        )

        customer_email = (
            getattr(order, "client_email", None)
            or metadata.get("email")
            or "Unknown"
        )

        order_id = (
            getattr(order, "id", None)
            or metadata.get("order_id")
            or "Legacy order"
        )

        amount = (
            payment_intent.get("amount_received")
            or payment_intent.get("amount")
            or 0
        )

        currency = (
            payment_intent.get("currency") or ""
        ).upper()

        zero_decimal = {
            "BIF", "CLP", "DJF", "GNF", "JPY",
            "KMF", "KRW", "MGA", "PYG", "RWF",
            "UGX", "VND", "VUV", "XAF", "XOF", "XPF",
        }

        divisor = 1 if currency in zero_decimal else 100

        amount_display = f"{amount / divisor:.2f} {currency}"

        event_labels = {
            "payment_intent.succeeded": "Payment successful",
            "payment_intent.payment_failed": "Payment failed",
            "payment_intent.processing": "Payment processing",
            "payment_intent.canceled": "Payment cancelled",
        }

        event_label = event_labels.get(
            event_type,
            event_type,
        )

        subject = (
            f"Enouza | {event_label} | Order #{order_id}"
        )

        message = f"""
ENOUZA PAYMENT NOTIFICATION

Event: {event_label}

Order ID: {order_id}

CUSTOMER
Name: {customer_name}
Email: {customer_email}

PAYMENT
Amount: {amount_display}
Currency: {currency}
PaymentIntent: {payment_intent_id}
Stripe status: {payment_status}

This notification was generated automatically by Enouza.
"""

        sent_count = send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[recipient],
            fail_silently=False,
        )

        if sent_count == 1:
            logger.info(
                "Payment notification successfully sent. PaymentIntent: %s",
                payment_intent_id,
            )
            return True

        logger.error(
            "Payment notification was not sent. PaymentIntent: %s",
            payment_intent_id,
        )

        return False

    except Exception:
        logger.exception(
            "Payment notification failed. PaymentIntent: %s",
            payment_intent.get("id", "Unknown"),
        )

        return False
