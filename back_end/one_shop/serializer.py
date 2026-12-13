from rest_framework import serializers
from .models import *
from django.core.exceptions import ValidationError
from django.http import HttpResponse
from rest_framework.response import Response
from django.contrib.auth import get_user_model, authenticate
import json

from django.contrib.auth.password_validation import validate_password

from django import forms
from rest_framework.exceptions import APIException

import cloudinary.uploader


class CustomException(APIException):
    status_code = 401  # Customize the status code
    default_detail = "A custom error occurred."  # Customize the error message
    default_code = "custom_error"


User = get_user_model()




import json

from django.db import transaction
from rest_framework import serializers

from .models import Address, Orders


# ==========================================
# ADDRESS SERIALIZER
# ==========================================

class AddressSerializer(serializers.ModelSerializer):

    class Meta:
        model = Address

        fields = [
            "id",
            "first_name",
            "last_name",
            "email",
            "phone_number",
            "address1",
            "address2",
            "city",
            "state",
            "country",
            "zipcode",
        ]

        read_only_fields = ["id"]

    def validate_email(self, value):
        return value.strip().lower()


# ==========================================
# CHECKOUT ITEM SERIALIZER
# ==========================================

class CheckoutItemSerializer(serializers.Serializer):

    id = serializers.IntegerField(min_value=1)

    quantity = serializers.IntegerField(
        min_value=1
    )

    sku_attr = serializers.JSONField()

    bundle_id = serializers.CharField(
        required=False,
        allow_null=True,
        allow_blank=True
    )

    bundle_offer_id = serializers.CharField(
        required=False,
        allow_null=True,
        allow_blank=True
    )

    def validate(self, attrs):

        bundle_id = attrs.get("bundle_id")
        bundle_offer_id = attrs.get("bundle_offer_id")

        if bool(bundle_id) != bool(bundle_offer_id):

            raise serializers.ValidationError(
                "Both bundle_id and bundle_offer_id are required "
                "for bundle items."
            )

        return attrs


# ==========================================
# CHECKOUT REQUEST SERIALIZER
# ==========================================

class CheckoutSerializer(serializers.Serializer):

    checkout_id = serializers.UUIDField()

    address = AddressSerializer()

    ordered_items = CheckoutItemSerializer(
        many=True,
        allow_empty=False
    )

    shipping_method = serializers.CharField(
        max_length=100
    )

    currency = serializers.ChoiceField(
        choices=["usd", "eur", "gbp"],
        default="usd"
    )



# ==========================================
# ORDER SERIALIZER
# ==========================================

class OrderSerializer(serializers.ModelSerializer):

    address = AddressSerializer(
        required=False,
        allow_null=True,
    )

    class Meta:
        model = Orders

        fields = "__all__"

        read_only_fields = [
            "id",
            "user",
            "currency",
            "payment_provider",
            "payment_method",
            "payment_status",
            "order_status",
            "total_price",
            "shipping_price",
            "delivery_time",
            "stripe_payment_intent_id",
            "stripe_payment_method_id",
            "stripe_charge_id",
            "checkout_id",
            "paid_at",
            "created_at",
            "updated_at",
        ]

    def validate_ordered_items(self, value):

        if isinstance(value, str):

            try:
                value = json.loads(value)

            except json.JSONDecodeError:

                raise serializers.ValidationError(
                    "Invalid ordered_items JSON."
                )

        if not isinstance(value, list):

            raise serializers.ValidationError(
                "Ordered items must be a list."
            )

        if not value:

            raise serializers.ValidationError(
                "The order cannot be empty."
            )

        for item in value:

            if not isinstance(item, dict):

                raise serializers.ValidationError(
                    "Each order item must be an object."
                )

            product_id = item.get("id")
            quantity = item.get("quantity")

            if type(product_id) is not int or product_id < 1:

                raise serializers.ValidationError(
                    "Invalid product ID."
                )

            if type(quantity) is not int or quantity < 1:

                raise serializers.ValidationError(
                    "Invalid product quantity."
                )

        return value

    @transaction.atomic
    def create(self, validated_data):

        address_data = validated_data.pop("address", None)

        address = None

        if address_data is not None:

            address = Address.objects.create(
                **address_data
            )

        order = Orders.objects.create(
            address=address,
            **validated_data
        )

        return order



class UpdatePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True)

    def validate_new_password(self, value):
        validate_password(value)  # Django's built-in password validators
        return value


class UserUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Users
        fields = [
            "id",
            "lastName",
            "firstName",
            "countryCode",
            "gender",
            "email",
            "birthDate",
            "country",
            "address",
            "joined_at",
        ]
        read_only_fields = ["id", "joined_at"]


class UserSerializer(serializers.ModelSerializer):

    class Meta:
        model = Users
        fields = (
            "id",
            "firstName",
            "lastName",
            "gender",
            "email",
            "password",
            "birthDate",
            "country",
            "countryCode",
            "address",
            "is_staff",
            "joined_at",
        )
        extra_kwargs = {
            "password": {"write_only": True},
        }


class UserCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Users
        fields = (
            "id",
            "firstName",
            "lastName",
            "gender",
            "email",
            "password",
            "country",
        )

    def validate_email(self, value):
        """
        Check if the email is already in use.
        """
        if Users.objects.filter(email=value).exists():
            raise serializers.ValidationError(
                "This email address is already registered."
            )
        return value

    def create(self, validated_data):
        user = Users.objects.create_user(
            firstName=validated_data["firstName"],
            lastName=validated_data["lastName"],
            gender=validated_data["gender"],
            email=validated_data["email"],
            password=validated_data["password"],
            country=validated_data["country"],
        )
        return user


class UserLoginSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)
    password = serializers.CharField(write_only=True, required=True)

    def validate(self, data):
        email = data.get("email")
        password = data.get("password")

        if not Users.objects.filter(email=email).exists():
            raise CustomException("This email address not registered.")

        if email and password:
            user = authenticate(
                request=self.context.get("request"), email=email, password=password
            )

            if user is None:

                raise serializers.ValidationError(
                    "Invalid login credentials. Please try again."
                )

        else:
            raise serializers.ValidationError("Username or email is required.")

        data["user"] = user
        return data


class UserRatingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = Users
        fields = ("firstName", "lastName", "country", "countryCode")


class getRatingSerializer(serializers.ModelSerializer):
    user = UserRatingsSerializer(read_only=True)

    class Meta:
        model = Rating
        fields = ["id", "stars", "review", "user", "product", "created_at"]
        read_only_fields = ["id", "created_at"]


class RatingSerializer(serializers.ModelSerializer):
    class Meta:
        model = Rating
        fields = ["id", "stars", "review", "user", "product", "created_at"]
        read_only_fields = ["id", "created_at"]


class ProductSerializer(serializers.ModelSerializer):

    def validate_price(self, value):
        if value < 0:
            raise serializers.ValidationError("Price cannot be negative.")
        return value

    class Meta:
        model = Products
        fields = ["id", "name","slug", "multimediaInfo", "category", "skuInfo", "external_product_id"]


class HeroProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = Products
        fields = ["id", "name","slug", "multimediaInfo", "category", "external_product_id"]


class ProductDetailsSerializer(serializers.ModelSerializer):
    available_shipping = serializers.JSONField()
    specifications = serializers.JSONField()
    seo = serializers.JSONField(required=False)
    tags = serializers.JSONField(required=False)
    skuInfo = serializers.JSONField()
    multimediaInfo = serializers.JSONField()
    read_only_fields = ["id", "release_date"]
    average_rating = serializers.FloatField(read_only=True, allow_null=True)
    ratings_count = serializers.IntegerField(read_only=True)
    five_star_count = serializers.IntegerField(read_only=True)
    four_star_count = serializers.IntegerField(read_only=True)
    three_star_count = serializers.IntegerField(read_only=True)
    two_star_count = serializers.IntegerField(read_only=True)
    one_star_count = serializers.IntegerField(read_only=True)
   

    class Meta:
        model = Products
        fields = "__all__"

from rest_framework import serializers
from .models import Newsletter, EmailLog


class NewsletterSerializer(serializers.ModelSerializer):
    class Meta:
        model = Newsletter
        fields = [
            "id",
            "email",
            "marketing_consent",
            "consent_date",
            "is_active",
            "subscribed_at",
            "unsubscribed_at",
        ]


class EmailLogSerializer(serializers.ModelSerializer):
    campaign_subject = serializers.CharField(
        source="campaign.subject",
        read_only=True
    )

    class Meta:
        model = EmailLog
        fields = [
            "id",
            "campaign",
            "campaign_subject",
            "recipient",
            "status",
            "error_message",
            "sent_at",
            "created_at",
        ]


class ContactUsSerializer(serializers.ModelSerializer):
    class Meta:
        model = Contact
        fields = ["id", "email", "message"]
        read_only_fields = ["id"]





class DisplaySerializer(serializers.ModelSerializer):
    header = serializers.JSONField(required=False)
    main_category = serializers.JSONField(required=False)
    category = serializers.JSONField(required=False)
    banners = serializers.JSONField(required=False)
    pop_up = serializers.JSONField(required=False)
    slider = serializers.ListField(required=False)

    class Meta:
        model = Display
        fields = "__all__"
