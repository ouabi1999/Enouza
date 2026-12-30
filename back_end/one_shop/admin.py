from django.conf import settings
from django.contrib import admin, messages
from django.core.mail import EmailMultiAlternatives
from django.template.response import TemplateResponse
from django.utils import timezone
from django.db import transaction
from .models import (
    Contact,
    Newsletter,
    EmailCampaign,
    EmailLog,
    Products,
    Display,
    Orders,
    Rating,
    Users,
)

# --------------------------------------------------
# USERS
# --------------------------------------------------


class TodoAdmin(admin.ModelAdmin):
    list_display = (
        "firstName",
        "lastName",
        "email",
        "birthDate",
        "country",
        "address",
        "joined_at",
        "reset_token",
        "token_expiration",
    )


# --------------------------------------------------
# RATINGS
# --------------------------------------------------


# --------------------------------------------------
# RATINGS
# --------------------------------------------------


def find_duplicate_ratings():
    groups = {}

    ratings = Rating.objects.all().only(
        "id",
        "user",
        "review",
        "created_at",
    )

    for rating in ratings.iterator():
        user = rating.user or {}
        review = rating.review or {}

        if not isinstance(user, dict) or not isinstance(review, dict):
            continue

        first_name = (user.get("firstName") or "").strip().casefold()
        last_name = (user.get("lastName") or "").strip().casefold()
        review_text = (review.get("text") or "").strip()

        # Ignore incomplete reviewer information or empty reviews.
        if not first_name or not last_name or not review_text:
            continue

        key = (
            first_name,
            last_name,
            review_text,
        )

        groups.setdefault(key, []).append(rating)

    duplicate_ids = []
    duplicate_groups = []

    for key, records in groups.items():
        if len(records) <= 1:
            continue

        # Keep the oldest rating.
        records.sort(key=lambda r: (r.created_at, r.id))

        duplicate_records = records[1:]

        duplicate_ids.extend(rating.id for rating in duplicate_records)

        duplicate_groups.append(
            {
                "reviewer": f"{records[0].user.get('firstName')} "
                f"{records[0].user.get('lastName')}",
                "review": records[0].review.get("text"),
                "kept_id": records[0].id,
                "duplicate_ids": [rating.id for rating in duplicate_records],
            }
        )

    return duplicate_ids, duplicate_groups


class RatingAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "stars",
        "review",
        "created_at",
    )

    list_filter = (
        "product",
        "created_at",
        "user",
        "id",
    )

    actions = (
        "preview_duplicate_ratings",
        "delete_duplicate_ratings",
    )

    @admin.action(description="1. Preview all duplicate ratings")
    def preview_duplicate_ratings(self, request, queryset):

        duplicate_ids, groups = find_duplicate_ratings()

        if not duplicate_ids:
            self.message_user(
                request,
                "No duplicate ratings found.",
                messages.SUCCESS,
            )
            return

        self.message_user(
            request,
            (
                f"Found {len(groups)} duplicate groups and "
                f"{len(duplicate_ids)} duplicate ratings. "
                f"Oldest ratings will be kept. "
                f"Review the results before using the delete action."
            ),
            messages.WARNING,
        )

        for group in groups[:10]:
            self.message_user(
                request,
                (
                    f"Reviewer: {group['reviewer']} | "
                    f"Keep ID: {group['kept_id']} | "
                    f"Delete IDs: {group['duplicate_ids']} | "
                    f"Review: {group['review'][:100]}"
                ),
                messages.INFO,
            )

        if len(groups) > 10:
            self.message_user(
                request,
                f"Showing first 10 of {len(groups)} duplicate groups.",
                messages.INFO,
            )

    @admin.action(description="2. DELETE all duplicate ratings (keep oldest)")
    def delete_duplicate_ratings(self, request, queryset):

        duplicate_ids, groups = find_duplicate_ratings()

        if not duplicate_ids:
            self.message_user(
                request,
                "No duplicate ratings found. Nothing deleted.",
                messages.SUCCESS,
            )
            return

        with transaction.atomic():
            deleted, _ = Rating.objects.filter(id__in=duplicate_ids).delete()

        self.message_user(
            request,
            (
                f"Successfully deleted {deleted} duplicate database "
                f"objects from {len(groups)} duplicate groups. "
                f"The oldest ratings were kept."
            ),
            messages.SUCCESS,
        )


# --------------------------------------------------
# CONTACT MESSAGES
# --------------------------------------------------


@admin.register(Contact)
class ContactAdmin(admin.ModelAdmin):
    list_display = ("id", "email", "is_read", "created_at")
    list_filter = ("is_read", "created_at")
    search_fields = ("email", "message")
    readonly_fields = ("created_at",)
    list_per_page = 25


# --------------------------------------------------
# NEWSLETTER SUBSCRIBERS
# --------------------------------------------------


@admin.register(Newsletter)
class NewsletterAdmin(admin.ModelAdmin):
    list_display = (
        "email",
        "marketing_consent",
        "is_active",
        "subscribed_at",
    )

    list_filter = (
        "marketing_consent",
        "is_active",
        "subscribed_at",
    )

    search_fields = ("email",)

    readonly_fields = (
        "unsubscribe_token",
        "subscribed_at",
        "unsubscribed_at",
    )

    list_per_page = 50


# --------------------------------------------------
# SEND CAMPAIGN EMAILS
# --------------------------------------------------


def send_campaign_emails(campaign):

    if campaign.status != "draft":
        raise ValueError("Only draft campaigns can be sent.")

    subscribers = Newsletter.objects.filter(
        is_active=True,
        marketing_consent=True,
    ).exclude(unsubscribe_token__isnull=True)

    recipient_count = subscribers.count()

    if recipient_count == 0:
        raise ValueError("There are no eligible subscribers with marketing consent.")

    # Mark campaign as sending before contacting SMTP.
    campaign.status = "sending"
    campaign.total_recipients = recipient_count
    campaign.successful_sends = 0
    campaign.failed_sends = 0
    campaign.sent_at = None
    campaign.save(
        update_fields=[
            "status",
            "total_recipients",
            "successful_sends",
            "failed_sends",
            "sent_at",
        ]
    )

    frontend_url = settings.FRONTEND_URL.rstrip("/")

    for subscriber in subscribers.iterator():

        log, created = EmailLog.objects.get_or_create(
            campaign=campaign,
            recipient=subscriber.email,
            defaults={"status": "failed"},
        )

        # Do not send twice to a recipient already marked as sent.
        if not created and log.status == "sent":
            continue

        unsubscribe_url = (
            f"{frontend_url}/unsubscribe/" f"{subscriber.unsubscribe_token}/"
        )

        html_content = campaign.content + f"""
            <hr style="border:none;border-top:1px solid #ddd;margin:30px 0;">

            <p style="font-size:12px;color:#777;">
                You received this email because you subscribed
                to Enouza marketing emails.
            </p>

            <p style="font-size:12px;">
                <a href="{unsubscribe_url}">
                    Unsubscribe from these emails
                </a>
            </p>
        """

        try:
            email = EmailMultiAlternatives(
                subject=campaign.subject,
                body=(
                    "You received an email from Enouza. "
                    "Please use an HTML-compatible email client."
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                to=[subscriber.email],
            )

            email.attach_alternative(html_content, "text/html")

            result = email.send(fail_silently=False)

            if result != 1:
                raise RuntimeError("The SMTP backend did not confirm the email send.")

            log.status = "sent"
            log.sent_at = timezone.now()
            log.error_message = ""
            log.save(
                update_fields=[
                    "status",
                    "sent_at",
                    "error_message",
                ]
            )

        except Exception as error:

            log.status = "failed"
            log.sent_at = None
            log.error_message = str(error)

            log.save(
                update_fields=[
                    "status",
                    "sent_at",
                    "error_message",
                ]
            )

    # Calculate final statistics from the actual email logs.
    campaign.successful_sends = campaign.email_logs.filter(status="sent").count()

    campaign.failed_sends = campaign.email_logs.filter(status="failed").count()

    campaign.status = "failed" if campaign.failed_sends > 0 else "sent"

    campaign.sent_at = timezone.now()

    campaign.save(
        update_fields=[
            "successful_sends",
            "failed_sends",
            "status",
            "sent_at",
        ]
    )

    return campaign


# --------------------------------------------------
# EMAIL CAMPAIGNS
# --------------------------------------------------


@admin.register(EmailCampaign)
class EmailCampaignAdmin(admin.ModelAdmin):

    list_display = (
        "subject",
        "status",
        "total_recipients",
        "successful_sends",
        "failed_sends",
        "created_at",
    )

    list_filter = ("status", "created_at")
    search_fields = ("subject",)

    readonly_fields = (
        "status",
        "total_recipients",
        "successful_sends",
        "failed_sends",
        "created_at",
        "sent_at",
    )

    actions = ["send_campaign"]

    fieldsets = (
        (
            "Campaign content",
            {
                "fields": (
                    "subject",
                    "content",
                )
            },
        ),
        (
            "Campaign statistics",
            {
                "fields": (
                    "status",
                    "total_recipients",
                    "successful_sends",
                    "failed_sends",
                    "created_at",
                    "sent_at",
                )
            },
        ),
    )

    @admin.action(description="Send selected campaign")
    def send_campaign(self, request, queryset):

        # Only allow one campaign at a time.
        if queryset.count() != 1:
            self.message_user(
                request,
                "Please select exactly one campaign.",
                level=messages.ERROR,
            )
            return

        campaign = queryset.first()

        if campaign.status != "draft":
            self.message_user(
                request,
                "Only draft campaigns can be sent.",
                level=messages.ERROR,
            )
            return

        recipient_count = (
            Newsletter.objects.filter(
                is_active=True,
                marketing_consent=True,
            )
            .exclude(unsubscribe_token__isnull=True)
            .count()
        )

        # First request: display confirmation page.
        if request.POST.get("confirm_send") != "1":

            context = {
                **self.admin_site.each_context(request),
                "opts": self.model._meta,
                "title": "Confirm campaign sending",
                "campaign": campaign,
                "recipient_count": recipient_count,
            }

            return TemplateResponse(
                request,
                "admin/one_shop/emailcampaign/send_confirmation.html",
                context,
            )

        # Second request: user confirmed sending.
        try:
            campaign = send_campaign_emails(campaign)

            self.message_user(
                request,
                (
                    f"Campaign completed. "
                    f"Successful: {campaign.successful_sends}. "
                    f"Failed: {campaign.failed_sends}."
                ),
                level=(
                    messages.SUCCESS if campaign.failed_sends == 0 else messages.WARNING
                ),
            )

        except Exception as error:

            self.message_user(
                request,
                f"Campaign could not be sent: {error}",
                level=messages.ERROR,
            )


# --------------------------------------------------
# EMAIL LOGS
# --------------------------------------------------


@admin.register(EmailLog)
class EmailLogAdmin(admin.ModelAdmin):

    list_display = (
        "recipient",
        "campaign",
        "status",
        "sent_at",
    )

    list_filter = (
        "status",
        "created_at",
    )

    search_fields = (
        "recipient",
        "campaign__subject",
    )

    readonly_fields = (
        "campaign",
        "recipient",
        "status",
        "error_message",
        "sent_at",
        "created_at",
    )

    list_per_page = 50


# --------------------------------------------------
# OTHER EXISTING MODELS
# --------------------------------------------------

admin.site.register(Products)
admin.site.register(Display)
admin.site.register(Orders)
admin.site.register(Rating, RatingAdmin)
admin.site.register(Users, TodoAdmin)
