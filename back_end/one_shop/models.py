from django.contrib.auth.models import (
    AbstractBaseUser,
    BaseUserManager,
    PermissionsMixin,
)
from django.db import models
import uuid
from django.utils import timezone
from django.conf import settings

def get_uuid():
    return str(uuid.uuid4())


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("The Email field must be set")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        return self.create_user(email, password, **extra_fields)


class Users(AbstractBaseUser, PermissionsMixin):
    id = models.UUIDField(primary_key=True, default=get_uuid, editable=False)
    lastName = models.CharField(max_length=35)
    firstName = models.CharField(max_length=30)
    gender = models.CharField(max_length=30)
    email = models.EmailField(max_length=100, unique=True)
    birthDate = models.DateField(null=True, blank=True)
    country = models.CharField(max_length=30)
    countryCode = models.CharField(max_length=30)
    address = models.TextField(null=True, blank=True)
    joined_at = models.DateField(default=timezone.now, blank=True, null=True)
    reset_token = models.CharField(null=True, max_length=30, blank=True)
    token_expiration = models.DateField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    objects = UserManager()
    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []

    def __str__(self):
        return self.lastName


class Products(models.Model):
    id = models.BigAutoField(primary_key=True, unique=True)  # type: ignore
    external_product_id = models.CharField(blank=True, null=True)
    name = models.JSONField()
    description = models.JSONField()
    brand = models.CharField(max_length=100, blank=True, null=True)
    skuInfo = models.JSONField()
    specifications = models.JSONField(blank=True, null=True)
    multimediaInfo = models.JSONField(blank=True, null=True)
    in_stock = models.BooleanField(default=True)
    category = models.CharField(max_length=255, blank=True, null=True)
    tags = models.JSONField(blank=True, null=True)
    isHero = models.BooleanField(default=False)
    warranty = models.CharField(max_length=100, blank=True, null=True)
    care_instructions = models.TextField(blank=True, null=True)
    release_date = models.DateTimeField(default=timezone.now, blank=True, null=True)
    sale_end_date = models.CharField(max_length=255, blank=True, null=True)
    available_shipping = models.JSONField(blank=True, null=True)
    return_policy = models.TextField(blank=True, null=True)
    country_of_origin = models.CharField(max_length=100, blank=True, null=True)
    social_media_links = models.JSONField(blank=True, null=True)
    orders = models.ManyToManyField("Orders", related_name="products", blank=True)
    supplierName = models.CharField(max_length=100, blank=True, null=True)
    fulFillmentNetworkName = models.CharField(max_length=100, blank=True, null=True)
    slug = models.SlugField(max_length=255, unique=True, db_index=True )
    bundle_offers = models.JSONField( default=dict, blank=True)
    def __str__(self):
        if isinstance(self.name, dict):
            # If name is a dictionary, try to extract a readable field
            return self.name.get(
                "en", next(iter(self.name.values()), "Unnamed Product")
            )
        elif isinstance(self.name, list):
            # If name is a list, join elements
            return ", ".join(map(str, self.name))
        return str(self.name or "Unnamed Product")


class GlobalCoupon(models.Model):
    id = models.UUIDField(primary_key=True, default=get_uuid, editable=False)
    global_coupon_code = models.CharField(max_length=30, blank=True, null=True)
    product = models.ForeignKey(
        "Products",
        on_delete=models.CASCADE,
        related_name="global_coupons",
        blank=True,
        null=True,
    )

    def __str__(self):
        return f"{self.global_coupon_code}"


class Address(models.Model):
    id = models.BigAutoField(primary_key=True, unique=True)
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    email = models.EmailField()
    phone_number = models.CharField(max_length=30, blank=True, null=True)
    address1 = models.CharField(max_length=255)
    address2 = models.CharField(max_length=255, blank=True, null=True)
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100, blank=True, null=True)
    country = models.CharField(max_length=100)
    zipcode = models.CharField(max_length=20)

    def __str__(self):
        return f"{self.address1}, {self.city}, {self.country}"


    
class Orders(models.Model):

    id = models.BigAutoField(primary_key=True)

    address = models.ForeignKey(
        Address,
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )
    client_name = models.CharField(max_length=200, blank=True, null=True)
    client_email = models.EmailField(blank=True, null=True)
    client_phone_number = models.CharField(max_length=20, blank=True, null=True)
    client_country = models.CharField(max_length=100, blank=True, null=True)
    client_city = models.CharField(max_length=100, blank=True, null=True)
     
    ordered_items = models.JSONField()

    shipping_method = models.CharField(max_length=100)

    shipping_price = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    delivery_time = models.CharField(max_length=100)

    total_price = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    currency = models.CharField(
        max_length=3,
        null=True,
        blank=True
    )

    payment_method = models.CharField(max_length=50)

    payment_provider = models.CharField(
        max_length=50,
        blank=True,
        null=True
    )

    order_status = models.CharField(
        max_length=20,
        choices=(
            ("pending", "Pending"),
            ("processing", "Processing"),
            ("shipped", "Shipped"),
            ("delivered", "Delivered"),
            ("cancelled", "Cancelled"),
        ),
        default="pending"
    )

    payment_status = models.CharField(
        max_length=20,
        choices=(
            ("unpaid", "Unpaid"),
            ("pending", "Pending"),
            ("paid", "Paid"),
            ("failed", "Failed"),
            ("refunded", "Refunded"),
        ),
        default="unpaid"
    )

    stripe_payment_intent_id = models.CharField(
        max_length=255,
        unique=True,
        null=True,
        blank=True
    )

    stripe_payment_method_id = models.CharField(
        max_length=255,
        null=True,
        blank=True
    )

    stripe_charge_id = models.CharField(
        max_length=255,
        null=True,
        blank=True
    )

    checkout_id = models.UUIDField(
        unique=True,
        null=True,
        blank=True,
        editable=False
    )

    paid_at = models.DateTimeField(
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name="orders",
        blank=True,
        null=True
    )

    def __str__(self):
        return f"Order {self.id} - {self.payment_method}"
    
    

class StripeWebhookEvent(models.Model):

    stripe_event_id = models.CharField(
        max_length=255,
        unique=True,
    )

    event_type = models.CharField(
        max_length=100,
    )

    processed_at = models.DateTimeField(
        auto_now_add=True,
    )

    def __str__(self):
        return f"{self.event_type} - {self.stripe_event_id}"

    class Meta:
        ordering = ["-processed_at"]
        verbose_name = "Stripe Webhook Event"
        verbose_name_plural = "Stripe Webhook Events"

    
class Rating(models.Model):
    id = models.BigAutoField(primary_key=True, unique=True)
    stars = models.IntegerField()
    review = models.JSONField()
    user = models.JSONField()
    product = models.ForeignKey('Products', on_delete=models.CASCADE, related_name='user_ratings')
    created_at = models.DateField(default=timezone.localdate)
    def __str__(self):
        return str(self.id)


    def __str__(self):
        return str(self.id)


class ShoppingCart(models.Model):
    id = models.BigAutoField(primary_key=True, unique=True)
    selected_color = models.CharField(max_length=50, blank=True, null=True)
    seledcted_color = models.CharField(max_length=50, blank=True, null=True)
    selected_quantity = models.IntegerField(blank=True, null=True)
    selected_size = models.CharField(max_length=50, blank=True, null=True)
    price = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    subtotal = models.DecimalField(
        max_digits=10, decimal_places=2, blank=True, null=True
    )

    def __str__(self):
        return f"Cart {self.id} with subtotal {self.subtotal}"


class Contact(models.Model):
    id = models.BigAutoField(primary_key=True)
    email = models.EmailField(max_length=200)
    message = models.TextField()
    created_at = models.DateTimeField(default=timezone.now)
    is_read = models.BooleanField(default=False)

    def __str__(self):
        return f"Contact from {self.email}"

    class Meta:
        ordering = ["-created_at"]



class Newsletter(models.Model):
    id = models.BigAutoField(primary_key=True)
    email = models.EmailField(max_length=200, unique=True)

    # Marketing permissions
    marketing_consent = models.BooleanField(default=False)
    consent_date = models.DateTimeField(null=True, blank=True)

    # Subscription management
    is_active = models.BooleanField(default=True)
    unsubscribe_token = models.UUIDField(
        default=uuid.uuid4,
        unique=True,
        editable=False
       )

    subscribed_at = models.DateTimeField(default=timezone.now)
    unsubscribed_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return self.email

    @property
    def can_receive_marketing(self):
        return self.is_active and self.marketing_consent

    class Meta:
        ordering = ["-subscribed_at"]





class EmailCampaign(models.Model):

    STATUS_CHOICES = [
        ("draft", "Draft"),
        ("sending", "Sending"),
        ("sent", "Sent"),
        ("failed", "Failed"),
    ]

    subject = models.CharField(max_length=250)
    content = models.TextField(
        help_text="HTML content of your marketing email."
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="draft"
    )

    total_recipients = models.PositiveIntegerField(default=0)
    successful_sends = models.PositiveIntegerField(default=0)
    failed_sends = models.PositiveIntegerField(default=0)

    created_at = models.DateTimeField(default=timezone.now)
    sent_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return self.subject

    class Meta:
        ordering = ["-created_at"]


class EmailLog(models.Model):

    STATUS_CHOICES = [
        ("sent", "Sent"),
        ("failed", "Failed"),
    ]

    campaign = models.ForeignKey(
        EmailCampaign,
        on_delete=models.CASCADE,
        related_name="email_logs"
    )

    recipient = models.EmailField()

    status = models.CharField(
        max_length=10,
        choices=STATUS_CHOICES
    )

    error_message = models.TextField(blank=True)
    sent_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["campaign", "recipient"],
                name="unique_campaign_recipient"
            )
        ]

    def __str__(self):
        return f"{self.recipient} - {self.status}"



class Display(models.Model):
    id = models.BigAutoField(primary_key=True, unique=True)
    logo = models.BinaryField(blank=True, null=True)
    header = models.JSONField(default=dict)
    main_category = models.JSONField(default=list)
    category = models.JSONField(default=list)
    banners = models.JSONField(default=list)
    slider = models.JSONField(default=list)
    pop_up = models.JSONField(default=dict)
    count_Down = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Display Settings {self.id}"