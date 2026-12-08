
from decimal import Decimal, InvalidOperation

import stripe

from django.conf import settings


stripe.api_key = settings.STRIPE_SECRET_KEY


# Stripe-supported card presentment currencies.
# Availability depends on your Stripe account country and payment method.
SUPPORTED_CURRENCIES = {
    "usd", "aed", "afn", "all", "amd", "ang", "aoa", "ars",
    "aud", "awg", "azn", "bam", "bbd", "bdt", "bif", "bmd",
    "bnd", "bob", "brl", "bsd", "bwp", "byn", "bzd", "cad",
    "cdf", "chf", "clp", "cny", "cop", "crc", "cve", "czk",
    "djf", "dkk", "dop", "dzd", "egp", "etb", "eur", "fjd",
    "fkp", "gbp", "gel", "gip", "gmd", "gnf", "gtq", "gyd",
    "hkd", "hnl", "htg", "huf", "idr", "ils", "inr", "isk",
    "jmd", "jpy", "kes", "kgs", "khr", "kmf", "krw", "kyd",
    "kzt", "lak", "lbp", "lkr", "lrd", "lsl", "mad", "mdl",
    "mga", "mkd", "mmk", "mnt", "mop", "mur", "mvr", "mwk",
    "mxn", "myr", "mzn", "nad", "ngn", "nio", "nok", "npr",
    "nzd", "pab", "pen", "pgk", "php", "pkr", "pln", "pyg",
    "qar", "ron", "rsd", "rub", "rwf", "sar", "sbd", "scr",
    "sek", "sgd", "shp", "sle", "sos", "srd", "std", "szl",
    "thb", "tjs", "top", "try", "ttd", "twd", "tzs", "uah",
    "ugx", "uyu", "uzs", "vnd", "vuv", "wst", "xaf", "xcd",
    "xcg", "xof", "xpf", "yer", "zar", "zmw",
}


# Stripe zero-decimal currencies.
# Amounts are sent without multiplying by 100.
ZERO_DECIMAL_CURRENCIES = {
    "bif",
    "clp",
    "djf",
    "gnf",
    "jpy",
    "kmf",
    "krw",
    "mga",
    "pyg",
    "rwf",
    "vnd",
    "vuv",
    "xaf",
    "xof",
    "xpf",
}


# ISK and UGX are represented with two decimal places
# for backward compatibility, but fractional units are not allowed.
WHOLE_UNIT_ONLY_CURRENCIES = {
    "isk",
    "ugx",
}


def normalize_currency(currency):
    """
    Normalize and validate a Stripe currency code.
    """

    if not isinstance(currency, str):
        raise ValueError("Invalid payment currency.")

    currency = currency.strip().lower()

    if currency not in SUPPORTED_CURRENCIES:
        raise ValueError(
            f"Unsupported payment currency: {currency.upper()}."
        )

    return currency


def get_currency_multiplier(currency):
    """
    Return the multiplier used to convert a major currency amount
    into Stripe's smallest currency unit.
    """

    currency = normalize_currency(currency)

    if currency in ZERO_DECIMAL_CURRENCIES:
        return Decimal("1")

    return Decimal("100")


def to_stripe_amount(amount, currency):
    """
    Convert a major currency amount into Stripe's smallest unit.

    Examples:
        USD 10.50 -> 1050
        EUR 20.00 -> 2000
        JPY 1000  -> 1000
    """

    currency = normalize_currency(currency)

    try:
        amount = Decimal(str(amount))
    except (InvalidOperation, TypeError, ValueError):
        raise ValueError("Invalid payment amount.")

    if not amount.is_finite() or amount <= 0:
        raise ValueError("Payment amount must be positive.")

    # ISK and UGX cannot contain fractional currency units.
    if currency in WHOLE_UNIT_ONLY_CURRENCIES:
        if amount != amount.to_integral_value():
            raise ValueError(
                f"{currency.upper()} does not support fractional "
                "currency units."
            )

    multiplier = get_currency_multiplier(currency)

    minor_amount = amount * multiplier

    if minor_amount != minor_amount.to_integral_value():
        raise ValueError(
            f"Invalid currency precision for {currency.upper()}."
        )

    minor_amount_int = int(minor_amount)

    # Stripe generally supports up to 8 digits for charge amounts,
    # with documented exceptions for certain currencies.
    if minor_amount_int > 99999999:
        raise ValueError("Payment amount exceeds the supported limit.")

    return minor_amount_int


def from_stripe_amount(amount, currency):
    """
    Convert Stripe's smallest currency unit into a major currency amount.

    Examples:
        1050 USD -> Decimal('10.50')
        1000 JPY -> Decimal('1000')
    """

    currency = normalize_currency(currency)

    try:
        amount = Decimal(str(amount))
    except (InvalidOperation, TypeError, ValueError):
        raise ValueError("Invalid Stripe payment amount.")

    if not amount.is_finite() or amount < 0:
        raise ValueError("Invalid Stripe payment amount.")

    if amount != amount.to_integral_value():
        raise ValueError(
            "Stripe payment amount must be an integer."
        )

    multiplier = get_currency_multiplier(currency)

    major_amount = amount / multiplier

    if currency in ZERO_DECIMAL_CURRENCIES:
        return major_amount.quantize(Decimal("1"))

    return major_amount.quantize(Decimal("0.01"))


def create_payment_intent(order):
    """
    Create or update a PaymentIntent for an order.

    Existing PaymentIntents cannot have their currency changed.
    """

    currency = normalize_currency(order.currency)

    amount = to_stripe_amount(
        order.total_price,
        currency,
    )

    if order.stripe_payment_intent_id:

        existing_intent = stripe.PaymentIntent.retrieve(
            order.stripe_payment_intent_id
        )

        if existing_intent.currency.lower() != currency:
            raise ValueError(
                "The order currency differs from the existing "
                "Stripe PaymentIntent currency. Cancel the old "
                "PaymentIntent and create a new one."
            )

        return stripe.PaymentIntent.modify(
            order.stripe_payment_intent_id,
            amount=amount,
            metadata={
                "order_id": str(order.id)
            },
        )

    return stripe.PaymentIntent.create(
        amount=amount,
        currency=currency,
        metadata={
            "order_id": str(order.id)
        },
        receipt_email=order.address.email,
        automatic_payment_methods={
            "enabled": True
        },
        idempotency_key=f"order-payment-{order.id}",
    )


def get_payment_method_type(payment_intent_id):
    """
    Retrieve the payment method type for a confirmed PaymentIntent
    by expanding the payment_method field.
    """

    intent = stripe.PaymentIntent.retrieve(
        payment_intent_id,
        expand=["payment_method"],
    )

    payment_method = intent.get("payment_method")

    if not payment_method:
        return None

    return payment_method.get("type")
