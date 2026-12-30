from rest_framework.views import APIView
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework import status
from django.db import transaction
from ..models import Rating, Products


class BulkCreateRatingsView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request):
        data = request.data

        if not isinstance(data, list) or not data:
            return Response(
                {"error": "Expected a non-empty array of ratings."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            ratings = []
            product_ids = set()

            for item in data:
                product_id = item.get("product")

                if not product_id:
                    return Response(
                        {"error": "Every rating must have a product ID."},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                stars = int(item["stars"])

                if not 1 <= stars <= 5:
                    return Response(
                        {"error": "Stars must be between 1 and 5."},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                product_ids.add(int(product_id))

            existing_ids = set(
                Products.objects.filter(id__in=product_ids)
                .values_list("id", flat=True)
            )

            missing_ids = product_ids - existing_ids

            if missing_ids:
                return Response(
                    {"error": f"Products not found: {sorted(missing_ids)}"},
                    status=status.HTTP_400_BAD_REQUEST
                )

            for item in data:
                ratings.append(
                   Rating(
                      stars=int(item["stars"]),
                      review=item["review"],
                      user=item["user"],
                      product_id=int(item["product"]),
                      created_at=item.get("created_at"),
                  )
                )

            with transaction.atomic():
                Rating.objects.bulk_create(
                    ratings,
                    batch_size=500
                )

            return Response(
                {
                    "message": "Ratings successfully created.",
                    "created": len(ratings)
                },
                status=status.HTTP_201_CREATED
            )

        except (ValueError, TypeError, KeyError) as error:
            return Response(
                {"error": str(error)},
                status=status.HTTP_400_BAD_REQUEST
            )