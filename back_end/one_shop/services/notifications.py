import logging
from html import escape

from django.conf import settings
from django.core.mail import EmailMultiAlternatives

from ..models import Orders, Products

logger = logging.getLogger(__name__)


def _safe(value):
    """Safely convert values into HTML text."""
    if value is None:
        return ""

    return escape(str(value))


def _get_product_name(product):
    name = product.name

    if isinstance(name, dict):
        return name.get("en") or next(iter(name.values()), "Product")

    return name or "Product"


def _get_product_variant(product, variant):
    sku_info = product.skuInfo or []

    for sku in sku_info:
        if sku.get("sku_attr") == variant:
            attributes = sku.get("attributes", {})

            if attributes:
                values = []

                for attribute_data in attributes.values():
                    value = attribute_data.get("value") or attribute_data.get(
                        "definitionName"
                    )

                    if value:
                        values.append(str(value))

                if values:
                    variant = ", ".join(values)

            return (
                variant,
                sku.get("sku_image")
                or sku.get("image")
                or (product.multimediaInfo or {}).get("main_image"),
            )

    return (variant, (product.multimediaInfo or {}).get("main_image"))


def _get_address_lines(address):
    """Extract customer shipping address information."""

    if not address:
        return ["No shipping address available"]

    fields = [
        "first_name",
        "last_name",
        "address1",
        "address2",
        "city",
        "state",
        "zipcode",
        "country",
    ]

    lines = []

    for field in fields:
        value = getattr(address, field, None)

        if value:
            lines.append(str(value))

    return lines or ["No shipping address available"]


def _build_product_rows(order):
    """Build product rows and include PRICE only when saved prices exist."""

    products_data = []

    for item in order.ordered_items:
        product = Products.objects.filter(id=item.get("id")).first()

        if not product:
            continue

        product_name = _get_product_name(product)
        variant = item.get("sku_attr", "")
        variant, product_image = _get_product_variant(product, variant)
        quantity = item.get("quantity", 1)

        # Keep zero as a valid price.
        item_price = item.get("price")

        if item_price is None or item_price == "":
            item_price = item.get("unit_price")

        has_price = item_price is not None and item_price != ""

        products_data.append(
            {
                "name": product_name,
                "variant": variant,
                "image": product_image,
                "quantity": quantity,
                "price": item_price,
                "has_price": has_price,
            }
        )

    # Hide the entire individual PRICE column if no saved prices exist.
    show_price = any(item["has_price"] for item in products_data)

    rows = []

    for item in products_data:
        image_html = ""

        if item["image"]:
            image_html = f"""
                <img
                    src="{_safe(item['image'])}"
                    width="64"
                    height="64"
                    alt="{_safe(item['name'])}"
                    style="
                        width:64px;
                        height:64px;
                        object-fit:cover;
                        border-radius:6px;
                        display:block;
                    "
                >
            """

        price_cell = ""

        if show_price:
            price_value = _safe(item["price"]) if item["has_price"] else ""

            price_cell = f"""
                <td style="
                    padding:16px 8px;
                    border-bottom:1px solid #eee;
                    text-align:right;
                    color:#25231f;
                    font-size:13px;
                    white-space:nowrap;
                ">
                    {price_value}
                </td>
            """

        rows.append(f"""
            <tr>
                <td style="padding:16px 8px;border-bottom:1px solid #eee;">
                    {image_html}
                </td>

                <td style="padding:16px 8px;border-bottom:1px solid #eee;">
                    <div style="
                        color:#25231f;
                        font-size:14px;
                        font-weight:600;
                    ">
                        {_safe(item["name"])}
                    </div>

                    <div style="
                        color:#888;
                        font-size:12px;
                        margin-top:5px;
                    ">
                        {_safe(item["variant"])}
                    </div>
                </td>

                <td style="
                    padding:16px 8px;
                    border-bottom:1px solid #eee;
                    text-align:center;
                    color:#555;
                ">
                    {_safe(item["quantity"])}
                </td>

                {price_cell}
            </tr>
        """)

    if not rows:
        colspan = 4 if show_price else 3

        return (
            f"""
            <tr>
                <td colspan="{colspan}" style="padding:20px;text-align:center;">
                    No product information available.
                </td>
            </tr>
        """,
            show_price,
        )

    return "".join(rows), show_price


def send_payment_notification(event_type, payment_intent, order=None):
    """
    Send a premium internal order notification.

    Only successful payments generate admin emails.
    """

    # Ignore every Stripe event except successful payments.
    if event_type != "payment_intent.succeeded":
        return False

    recipient = getattr(
        settings,
        "ORDER_NOTIFICATION_EMAIL",
        None,
    )

    if not recipient:
        logger.error("Order notification failed: ORDER_NOTIFICATION_EMAIL is missing.")
        return False

    try:
        metadata = dict(payment_intent.get("metadata") or {})
        payment_intent_id = payment_intent.get("id")

        # Retrieve the saved order if it wasn't supplied.
        if not order:
            order_id = metadata.get("order_id")

            if order_id:
                order = (
                    Orders.objects.select_related("address").filter(id=order_id).first()
                )

        if not order:
            logger.error(
                "Successful payment has no matching order. PaymentIntent: %s",
                payment_intent_id,
            )
            return False

        # Customer information
        customer_name = order.client_name or "Customer"
        customer_email = order.client_email or "Unknown"
        customer_phone = order.client_phone_number or "Not provided"

        # Order information
        order_id = order.id
        currency = (order.currency or "").upper()
        total_price = order.total_price

        # ORDER TOTAL remains visible regardless of individual item prices.
        amount_display = f"{total_price} {currency}"

        order_date = getattr(order, "paid_at", None) or getattr(
            order, "created_at", None
        )

        order_date_display = (
            order_date.strftime("%d %B %Y, %H:%M") if order_date else "Recently"
        )

        payment_method = getattr(order, "payment_method", None) or "Stripe"

        shipping_address = _get_address_lines(order.address)
        address_html = "<br>".join(_safe(line) for line in shipping_address)

        product_rows, show_product_prices = _build_product_rows(order)

        product_price_header = (
            '<td style="padding:12px 8px;text-align:right;">PRICE</td>'
            if show_product_prices
            else ""
        )

        subject = f"ENOUZA | New Order #{order_id} | {amount_display}"

        # Premium ENOUZA HTML email - light appearance.
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <meta name="color-scheme" content="light">
            <meta name="supported-color-schemes" content="light">

            <title>New ENOUZA Order</title>

            <style>
                :root {{
                    color-scheme: light only;
                    supported-color-schemes: light;
                }}

                body, table, td, div, p, h1, h2, h3 {{
                    color-scheme: light;
                }}
            </style>
        </head>

        <body style="
            margin:0;
            padding:30px 12px;
            background:#f5f3ef;
            font-family:Arial,Helvetica,sans-serif;
            color:#25231f;
            color-scheme:light;
        ">

            <table width="100%" cellpadding="0" cellspacing="0"
                bgcolor="#ffffff"
                style="
                    max-width:680px;
                    margin:auto;
                    background-color:#ffffff;
                    color:#25231f;
                    color-scheme:light;
                ">

                <!-- HEADER -->
                <tr>
                    <td style="
                        padding:30px 35px;
                        text-align:center;
                        border-bottom:1px solid #eee;
                    ">
                        <div style="
                            font-family:Georgia,serif;
                            font-size:27px;
                            letter-spacing:4px;
                            color:#25231f;
                        ">
                            ENOUZA
                        </div>

                        <div style="
                            margin-top:9px;
                            font-size:10px;
                            letter-spacing:3px;
                            color:#a58b68;
                        ">
                            STORE NOTIFICATION
                        </div>
                    </td>
                </tr>

                <!-- SUCCESS MESSAGE -->
                <tr>
                    <td style="padding:40px 35px 25px;">

                        <div style="
                            color:#a58b68;
                            font-size:11px;
                            letter-spacing:2px;
                            font-weight:bold;
                        ">
                            NEW ORDER RECEIVED
                        </div>

                        <h1 style="
                            margin:13px 0;
                            font-family:Georgia,serif;
                            font-size:30px;
                            font-weight:normal;
                            color:#25231f;
                        ">
                            A new order is in.
                        </h1>

                        <p style="
                            color:#777;
                            font-size:14px;
                            line-height:1.7;
                        ">
                            A customer has successfully completed
                            their payment. Here are the order details.
                        </p>

                        <div style="
                            margin-top:25px;
                            padding:22px;
                            background:#f7f5f0;
                            border:1px solid #e9e3d9;
                        ">
                            <div style="
                                color:#888;
                                font-size:10px;
                                letter-spacing:2px;
                            ">
                                ORDER TOTAL
                            </div>

                            <div style="
                                margin-top:10px;
                                font-family:Georgia,serif;
                                font-size:30px;
                                color:#25231f;
                            ">
                                {_safe(amount_display)}
                            </div>

                            <div style="
                                margin-top:12px;
                                font-size:12px;
                                color:#777;
                            ">
                                ORDER #{_safe(order_id)}
                                &nbsp; · &nbsp;
                                {_safe(order_date_display)}
                            </div>

                            <div style="
                                margin-top:12px;
                                color:#477451;
                                font-size:12px;
                                font-weight:bold;
                            ">
                                PAYMENT SUCCESSFUL
                            </div>
                        </div>

                    </td>
                </tr>

                <!-- CUSTOMER -->
                <tr>
                    <td style="padding:10px 35px 25px;">

                        <h3 style="
                            font-size:12px;
                            letter-spacing:2px;
                            color:#a58b68;
                            margin-bottom:18px;
                        ">
                            CUSTOMER INFORMATION
                        </h3>

                        <table width="100%" cellpadding="0" cellspacing="0">

                            <tr>
                                <td style="padding:8px 0;color:#888;font-size:13px;">
                                    Name
                                </td>
                                <td style="padding:8px 0;text-align:right;font-size:13px;color:#25231f;">
                                    {_safe(customer_name)}
                                </td>
                            </tr>

                            <tr>
                                <td style="padding:8px 0;color:#888;font-size:13px;">
                                    Email
                                </td>
                                <td style="padding:8px 0;text-align:right;font-size:13px;color:#25231f;">
                                    {_safe(customer_email)}
                                </td>
                            </tr>

                            <tr>
                                <td style="padding:8px 0;color:#888;font-size:13px;">
                                    Phone
                                </td>
                                <td style="padding:8px 0;text-align:right;font-size:13px;color:#25231f;">
                                    {_safe(customer_phone)}
                                </td>
                            </tr>

                        </table>

                    </td>
                </tr>

                <!-- PRODUCTS -->
                <tr>
                    <td style="padding:10px 35px 30px;">

                        <h3 style="
                            font-size:12px;
                            letter-spacing:2px;
                            color:#a58b68;
                            margin-bottom:15px;
                        ">
                            ORDER ITEMS
                        </h3>

                        <table width="100%" cellpadding="0" cellspacing="0">

                            <tr bgcolor="#f7f5f0" style="
                                background-color:#f7f5f0;
                                font-size:10px;
                                color:#888;
                                letter-spacing:1px;
                            ">
                                <td style="padding:12px 8px;">ITEM</td>
                                <td style="padding:12px 8px;">PRODUCT</td>
                                <td style="padding:12px 8px;text-align:center;">QTY</td>
                                {product_price_header}
                            </tr>

                            {product_rows}

                        </table>

                    </td>
                </tr>

                <!-- SHIPPING -->
                <tr>
                    <td style="
                        padding:10px 35px 30px;
                        border-top:1px solid #eee;
                    ">

                        <h3 style="
                            font-size:12px;
                            letter-spacing:2px;
                            color:#a58b68;
                            margin-bottom:18px;
                        ">
                            SHIPPING INFORMATION
                        </h3>

                        <div style="
                            font-size:13px;
                            line-height:1.9;
                            color:#555;
                        ">
                            {address_html}
                        </div>

                    </td>
                </tr>

                <!-- PAYMENT -->
                <tr>
                    <td style="
                        padding:10px 35px 35px;
                        border-top:1px solid #eee;
                    ">

                        <h3 style="
                            font-size:12px;
                            letter-spacing:2px;
                            color:#a58b68;
                            margin-bottom:18px;
                        ">
                            PAYMENT DETAILS
                        </h3>

                        <div style="font-size:13px;line-height:2;color:#666;">
                            Payment method: {_safe(payment_method)}<br>
                            Stripe status: Successful<br>
                            Payment reference: {_safe(payment_intent_id)}
                        </div>

                    </td>
                </tr>

                <!-- FOOTER -->
                <tr>
                    <td bgcolor="#25231f" style="
                        padding:25px;
                        text-align:center;
                        background-color:#25231f;
                    ">

                        <div style="
                            color:#ffffff;
                            font-family:Georgia,serif;
                            font-size:19px;
                            letter-spacing:3px;
                        ">
                            ENOUZA
                        </div>

                        <div style="
                            margin-top:10px;
                            color:#c2b49d;
                            font-size:10px;
                            letter-spacing:2px;
                        ">
                            LIGHTING, CURATED DIFFERENTLY.
                        </div>

                        <div style="
                            margin-top:18px;
                            color:#999;
                            font-size:10px;
                        ">
                            Automated order notification.
                            Please do not reply.
                        </div>

                    </td>
                </tr>

            </table>

        </body>
        </html>
        """

        text_content = f"""
ENOUZA - NEW ORDER RECEIVED

Order #{order_id}

Payment: SUCCESSFUL
Total: {amount_display}
Date: {order_date_display}

CUSTOMER
Name: {customer_name}
Email: {customer_email}
Phone: {customer_phone}

SHIPPING ADDRESS
{" ".join(shipping_address)}

PAYMENT
Method: {payment_method}
Stripe PaymentIntent: {payment_intent_id}

This is an automated ENOUZA notification.
"""

        email = EmailMultiAlternatives(
            subject=subject,
            body=text_content,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[recipient],
        )

        email.attach_alternative(html_content, "text/html")

        sent_count = email.send(fail_silently=False)

        if sent_count == 1:
            logger.info(
                "New order notification sent. Order: %s, PaymentIntent: %s",
                order_id,
                payment_intent_id,
            )
            return True

        logger.error(
            "New order notification was not sent. Order: %s",
            order_id,
        )

        return False

    except Exception:
        logger.exception(
            "New order notification failed. PaymentIntent: %s",
            payment_intent.get("id", "Unknown"),
        )

        return False
