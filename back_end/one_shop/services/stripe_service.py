from decimal import Decimal

import stripe

from django.conf import settings


stripe.api_key = settings.STRIPE_SECRET_KEY


SUPPORTED_CURRENCIES = {
    "usd",
    "eur",
    "gbp",
}


def to_stripe_amount(amount, currency):

    currency = currency.lower()

    if currency not in SUPPORTED_CURRENCIES:

        raise ValueError(
            "Unsupported payment currency."
        )

    amount = Decimal(str(amount))

    if not amount.is_finite() or amount <= 0:

        raise ValueError(
            "Payment amount must be positive."
        )

    minor_amount = amount * Decimal("100")

    if minor_amount != minor_amount.to_integral_value():

        raise ValueError(
            "Invalid currency precision."
        )

    return int(minor_amount)


def from_stripe_amount(amount, currency):

    currency = currency.lower()

    if currency not in SUPPORTED_CURRENCIES:

        raise ValueError(
            "Unsupported payment currency."
        )

    return (
        Decimal(str(amount)) / Decimal("100")
    ).quantize(Decimal("0.01"))


def create_payment_intent(order):

    if order.stripe_payment_intent_id:

        return stripe.PaymentIntent.retrieve(
            order.stripe_payment_intent_id
        )

    return stripe.PaymentIntent.create(

        amount=to_stripe_amount(
            order.total_price,
            order.currency
        ),

        currency=order.currency.lower(),

        metadata={
            "order_id": str(order.id)
        },

        receipt_email=order.address.email,

        automatic_payment_methods={
            "enabled": True
        },

        idempotency_key=f"order-payment-{order.id}"
    )


def get_payment_method_type(payment_intent):

    payment_method_id = payment_intent.get(
        "payment_method"
    )

    if not payment_method_id:
        return None

    payment_method = stripe.PaymentMethod.retrieve(
        payment_method_id
    )

    return payment_method.get("type")