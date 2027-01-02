from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from ..models import Products


class CartSynchronizeView(APIView):

    def post(self, request):

        items = request.data.get("items", [])

        if not isinstance(items, list):
            return Response(
                {"error": "Items must be a list."}, status=status.HTTP_400_BAD_REQUEST
            )

        if len(items) > 200:
            return Response(
                {"error": "Too many cart items."}, status=status.HTTP_400_BAD_REQUEST
            )

        product_ids = set()

        for item in items:
            if not isinstance(item, dict):
                continue

            product_id = item.get("product_id")

            if (
                product_id is not None
                and not isinstance(product_id, bool)
                and str(product_id).isdigit()
            ):
                product_ids.add(int(product_id))

        products = Products.objects.filter(id__in=product_ids).only(
            "id",
            "skuInfo",
            "in_stock",
            "name",
            "bundle_offers",
        )

        products_by_id = {product.id: product for product in products}

        synchronized_items = []

        for item in items:

            product_id = item.get("product_id")
            sku_attr = item.get("sku_attr")

            try:
                product_id = int(product_id)
            except (TypeError, ValueError):
                product_id = None

            product = products_by_id.get(product_id)

            result = {
                "product_id": product_id,
                "sku_attr": sku_attr,
                "found": False,
                "available": False,
                "sku": None,
                "bundle_offers": None,
                "name": None,
            }

            if not product or not sku_attr:
                synchronized_items.append(result)
                continue

            sku_info = product.skuInfo

            if isinstance(sku_info, dict):
                skus = (
                    sku_info.get("skus")
                    or sku_info.get("items")
                    or sku_info.get("list")
                    or [sku_info]
                )
            elif isinstance(sku_info, list):
                skus = sku_info
            else:
                skus = []

            matching_sku = next(
                (
                    sku
                    for sku in skus
                    if isinstance(sku, dict)
                    and str(sku.get("sku_attr")) == str(sku_attr)
                ),
                None,
            )

            if not matching_sku:
                synchronized_items.append(result)
                continue

            try:
                selling_price = float(matching_sku["sellingPrice"])

                compare_price = float(matching_sku.get("comparePrice", selling_price))

                stock = int(matching_sku.get("available_stock", 0))

                if selling_price < 0 or compare_price < 0 or stock < 0:
                    raise ValueError("Invalid SKU values.")

            except (TypeError, ValueError, KeyError):
                synchronized_items.append(result)
                continue

            current_sku = {
                **matching_sku,
                "sellingPrice": selling_price,
                "comparePrice": max(compare_price, selling_price),
                "available_stock": stock,
            }

            result.update(
                {
                    "found": True,
                    "available": bool(product.in_stock and stock > 0),
                    "sku": current_sku,
                    "bundle_offers": product.bundle_offers,
                    "name": product.name,
                }
            )

            synchronized_items.append(result)

        return Response({"items": synchronized_items})
