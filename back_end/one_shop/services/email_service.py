
import logging

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string

from ..models import Orders, Products

logger = logging.getLogger(__name__)


def send_order_confirmation_email(order_id):
    """
    Send a branded order confirmation email to the customer
    and a copy to the store notification email.
    """

    try:
        order = Orders.objects.select_related("address").get(
            id=order_id
        )

        if not order.client_email:
            logger.warning(
                "Order %s has no customer email.",
                order.id
            )
            return False

        email_items = []

        for item in order.ordered_items:

            product_id = item.get("id")

            product = Products.objects.filter(
                id=product_id
            ).first()

            if not product:
                logger.warning(
                    "Product %s not found for order %s.",
                    product_id,
                    order.id
                )
                continue

            # Product name
            product_name = product.name

            if isinstance(product_name, dict):
                product_name = (
                    product_name.get("en")
                    or next(iter(product_name.values()), "Product")
                )

            # Product image
            multimedia = product.multimediaInfo or {}
            product_image = multimedia.get("main_image")

            # Variant
            variant = item.get("sku_attr", "")

            # Find matching SKU variant
            sku_info = product.skuInfo or []

            for sku in sku_info:
                if sku.get("sku_attr") == variant:
                    attributes = sku.get("attributes", {})

                    if attributes:
                        variant_values = []

                        for attribute_name, attribute_data in attributes.items():
                            value = attribute_data.get("value")
                            definition = attribute_data.get(
                                "definitionName"
                            )

                            display_value = value or definition

                            if display_value:
                                variant_values.append(
                                    str(display_value)
                                )

                        if variant_values:
                            variant = ", ".join(variant_values)

                    product_image = (
                        sku.get("sku_image")
                        or sku.get("image")
                        or product_image
                    )

                    break

            email_items.append({
                "name": product_name,
                "image": product_image,
                "variant": variant,
                "quantity": item.get("quantity", 1),
            })

        address = order.address

        context = {
            "order": order,
            "items": email_items,
            "customer_name": order.client_name or "Customer",
            "shipping_address": address,
            "frontend_url": settings.FRONTEND_URL,
            "logo_url": "https://res.cloudinary.com/dzpzy1o1y/image/upload/v1798158809/ENOUZA_Ornate_Serif_Wordmark_ekvu9m.png",
        }

        subject = f"Your ENOUZA order #{order.id} is confirmed"

        html_content = render_to_string(
            "emails/order_confirmation.html",
            context
        )

        # Internal notification recipient
        notification_email = getattr(
            settings,
            "ORDER_NOTIFICATION_EMAIL",
            None
        )

        bcc_recipients = []

        if (
            notification_email
            and notification_email.strip().lower()
            != order.client_email.strip().lower()
        ):
            bcc_recipients.append(notification_email.strip())

        email = EmailMultiAlternatives(
            subject=subject,
            body=(
                f"Thank you for your order, "
                f"{context['customer_name']}.\n"
                f"Your ENOUZA order #{order.id} is confirmed."
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[order.client_email],
            bcc=bcc_recipients,
        )

        email.attach_alternative(
            html_content,
            "text/html"
        )

        email.send(fail_silently=False)

        logger.info(
            "Order confirmation email sent for order %s. "
            "Customer: %s, internal BCC: %s",
            order.id,
            order.client_email,
            notification_email or "Not configured"
        )

        return True

    except Exception:
        logger.exception(
            "Failed to send confirmation email for order %s.",
            order_id
        )
        return False
