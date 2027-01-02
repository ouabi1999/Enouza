from rest_framework import status
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from django.core.paginator import Paginator
from django.http.response import JsonResponse
import json
from rest_framework.views import APIView
from ..models import Products
from django.db.models import Count
from django.http import JsonResponse
from django.db.models import Avg, Count, Value
from django.db.models.functions import Coalesce
from django.utils.text import slugify
from rest_framework.pagination import PageNumberPagination

class CartSynchronizeView(APIView):
    """
    Return the latest prices and stock for products
    and SKU variants already stored in the customer's cart.
    """

    def post(self, request):
        items = request.data.get("items", [])

        if not isinstance(items, list):
            return Response(
                {"error": "items must be a list."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(items) > 200:
            return Response(
                {"error": "Too many cart items."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Validate and collect requested product IDs.
        requested_items = []
        product_ids = set()

        for item in items:
            if not isinstance(item, dict):
                return Response(
                    {"error": "Invalid cart item."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            product_id = item.get("product_id")
            sku_attr = item.get("sku_attr")

            if product_id is None or not isinstance(sku_attr, str) or not sku_attr:
                return Response(
                    {"error": "product_id and sku_attr are required."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            try:
                product_id = int(product_id)
            except (TypeError, ValueError):
                return Response(
                    {"error": "Invalid product_id."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            requested_items.append({
                "product_id": product_id,
                "sku_attr": sku_attr,
            })

            product_ids.add(product_id)

        # Fetch all requested products in one query.
        products = Products.objects.filter(
            id__in=product_ids
        ).only(
            "id",
            "skuInfo",
            "in_stock",
        )

        products_by_id = {
            product.id: product
            for product in products
        }

        synchronized_items = []

        for requested in requested_items:
            product = products_by_id.get(requested["product_id"])

            if not product:
                synchronized_items.append({
                    **requested,
                    "available": False,
                    "reason": "product_not_found",
                })
                continue

            sku_info = product.skuInfo

            # Support the existing possible SKU JSON structures.
            if isinstance(sku_info, list):
                skus = sku_info

            elif isinstance(sku_info, dict):
                skus = (
                    sku_info.get("skus")
                    or sku_info.get("items")
                    or sku_info.get("list")
                    or [sku_info]
                )

            else:
                skus = []

            matched_sku = next(
                (
                    sku for sku in skus
                    if isinstance(sku, dict)
                    and str(sku.get("sku_attr"))
                    == requested["sku_attr"]
                ),
                None,
            )

            if not matched_sku:
                synchronized_items.append({
                    **requested,
                    "available": False,
                    "reason": "variant_not_found",
                })
                continue

            try:
                selling_price = float(
                    matched_sku["sellingPrice"]
                )

                compare_price = float(
                    matched_sku.get("comparePrice") or selling_price
                )

                stock = int(
                    matched_sku.get("available_stock", 0)
                )

                if selling_price < 0 or stock < 0:
                    raise ValueError("Invalid price or stock.")

            except (TypeError, ValueError, KeyError):
                synchronized_items.append({
                    **requested,
                    "available": False,
                    "reason": "invalid_variant_data",
                })
                continue

            synchronized_items.append({
                **requested,
                "available": bool(product.in_stock and stock > 0),
                "sellingPrice": selling_price,
                "comparePrice": compare_price,
                "available_stock": stock,
            })

        return Response(
            {
                "items": synchronized_items,
            },
            status=status.HTTP_200_OK,
        )
