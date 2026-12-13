
from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.utils import timezone
from django.db import transaction
from django.db.models import Sum
from django.shortcuts import get_object_or_404

from rest_framework.permissions import IsAdminUser, AllowAny
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from ..models import Newsletter, EmailCampaign, EmailLog
from ..serializer import ContactUsSerializer, NewsletterSerializer, EmailLogSerializer

from rest_framework import generics
from rest_framework.permissions import IsAdminUser
from rest_framework.pagination import PageNumberPagination


# -----------------------------------------
# CONTACT US
# -----------------------------------------

class ContactUsView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = ContactUsSerializer(data=request.data)

        if serializer.is_valid():
            serializer.save()

            return Response(
                {"message": "Your message has been received."},
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


# -----------------------------------------
# NEWSLETTER SUBSCRIPTION
# -----------------------------------------

class NewsLetterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = NewsLetterSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        email = serializer.validated_data["email"]

        newsletter, created = Newsletter.objects.get_or_create(
            email=email,
            defaults={
                "marketing_consent": request.data.get(
                    "marketing_consent", False
                )
            }
        )

        if not created:
            return Response(
                {"message": "This email is already subscribed."},
                status=status.HTTP_200_OK
            )

        return Response(
            {"message": "Newsletter subscription successful."},
            status=status.HTTP_201_CREATED
        )


# -----------------------------------------
# SEND MARKETING CAMPAIGN
# -----------------------------------------

def send_marketing_campaign(campaign):

    if campaign.status != "draft":
        raise ValueError("Only draft campaigns can be sent.")

    subscribers = Newsletter.objects.filter(
        is_active=True,
        marketing_consent=True
    )

    campaign.status = "sending"
    campaign.total_recipients = subscribers.count()
    campaign.successful_sends = 0
    campaign.failed_sends = 0
    campaign.save()

    for subscriber in subscribers.iterator():

        try:
            with transaction.atomic():

                log, created = EmailLog.objects.get_or_create(
                    campaign=campaign,
                    recipient=subscriber.email,
                    defaults={"status": "failed"}
                )

                if not created and log.status == "sent":
                    continue

                unsubscribe_url = (
                    f"{settings.FRONTEND_URL.rstrip('/')}/unsubscribe/"
                    f"{subscriber.unsubscribe_token}/"
                )

                html_content = (
                    campaign.content
                    + f"""
                    <hr>
                    <p style="font-size:12px;color:#777;">
                        You received this email because you subscribed
                        to Enouza marketing emails.
                    </p>
                    <p>
                        <a href="{unsubscribe_url}">
                            Unsubscribe
                        </a>
                    </p>
                    """
                )

                email = EmailMultiAlternatives(
                    subject=campaign.subject,
                    body=(
                        "Please view this email in an "
                        "HTML-compatible email client."
                    ),
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    to=[subscriber.email],
                )

                email.attach_alternative(html_content, "text/html")
                email.send(fail_silently=False)

                log.status = "sent"
                log.sent_at = timezone.now()
                log.error_message = ""
                log.save()

                campaign.successful_sends += 1

        except Exception as error:

            EmailLog.objects.update_or_create(
                campaign=campaign,
                recipient=subscriber.email,
                defaults={
                    "status": "failed",
                    "error_message": str(error),
                }
            )

            campaign.failed_sends += 1

        campaign.save(
            update_fields=[
                "successful_sends",
                "failed_sends",
            ]
        )

    campaign.status = (
        "sent" if campaign.failed_sends == 0 else "failed"
    )

    campaign.sent_at = timezone.now()
    campaign.save()

    return campaign


# -----------------------------------------
# SEND CAMPAIGN API
# -----------------------------------------

class SendEmailCampaignView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        campaign = get_object_or_404(
            EmailCampaign,
            pk=pk
        )

        try:
            campaign = send_marketing_campaign(campaign)

            return Response({
                "message": "Campaign processing completed.",
                "total_recipients": campaign.total_recipients,
                "successful_sends": campaign.successful_sends,
                "failed_sends": campaign.failed_sends,
                "status": campaign.status,
            })

        except ValueError as error:
            return Response(
                {"error": str(error)},
                status=status.HTTP_400_BAD_REQUEST
            )


# -----------------------------------------
# CAMPAIGN LIST AND CREATE
# -----------------------------------------

class EmailCampaignListCreateView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        campaigns = EmailCampaign.objects.all()

        data = [{
            "id": campaign.id,
            "subject": campaign.subject,
            "status": campaign.status,
            "total_recipients": campaign.total_recipients,
            "successful_sends": campaign.successful_sends,
            "failed_sends": campaign.failed_sends,
            "created_at": campaign.created_at,
        } for campaign in campaigns]

        return Response(data)

    def post(self, request):
        subject = request.data.get("subject")
        content = request.data.get("content")

        if not subject or not content:
            return Response(
                {"error": "Subject and content are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        campaign = EmailCampaign.objects.create(
            subject=subject,
            content=content
        )

        return Response(
            {
                "message": "Campaign created.",
                "id": campaign.id
            },
            status=status.HTTP_201_CREATED
        )


# -----------------------------------------
# CAMPAIGN DETAILS
# -----------------------------------------

class EmailCampaignDetailView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request, pk):
        campaign = get_object_or_404(
            EmailCampaign,
            pk=pk
        )

        return Response({
            "id": campaign.id,
            "subject": campaign.subject,
            "content": campaign.content,
            "status": campaign.status,
        })

    def put(self, request, pk):
        campaign = get_object_or_404(
            EmailCampaign,
            pk=pk
        )

        if campaign.status != "draft":
            return Response(
                {"error": "Only draft campaigns can be edited."},
                status=status.HTTP_400_BAD_REQUEST
            )

        campaign.subject = request.data.get(
            "subject", campaign.subject
        )

        campaign.content = request.data.get(
            "content", campaign.content
        )

        campaign.save()

        return Response({
            "message": "Campaign updated."
        })


# -----------------------------------------
# CAMPAIGN STATISTICS
# -----------------------------------------

class EmailCampaignStatsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request, pk):
        campaign = get_object_or_404(
            EmailCampaign,
            pk=pk
        )

        return Response({
            "subject": campaign.subject,
            "total_recipients": campaign.total_recipients,
            "successful_sends": campaign.successful_sends,
            "failed_sends": campaign.failed_sends,
            "status": campaign.status,
        })


# -----------------------------------------
# EMAIL MARKETING OVERVIEW STATISTICS
# -----------------------------------------

class EmailMarketingOverviewStatsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):

        total_subscribers = Newsletter.objects.filter(
            is_active=True,
            marketing_consent=True
        ).count()

        campaigns_sent = EmailCampaign.objects.filter(
            sent_at__isnull=False
        ).count()

        successful_emails = (
            EmailCampaign.objects.aggregate(
                total=Sum("successful_sends")
            )["total"] or 0
        )

        failed_emails = (
            EmailCampaign.objects.aggregate(
                total=Sum("failed_sends")
            )["total"] or 0
        )

        return Response({
            "total_subscribers": total_subscribers,
            "campaigns_sent": campaigns_sent,
            "successful_emails": successful_emails,
            "failed_emails": failed_emails,
        })


# -----------------------------------------
# UNSUBSCRIBE NEWSLETTER
# -----------------------------------------

class UnsubscribeNewsletterView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, token):
        subscriber = get_object_or_404(
            Newsletter,
            unsubscribe_token=token
        )

        if subscriber.is_active:
            subscriber.is_active = False
            subscriber.marketing_consent = False
            subscriber.unsubscribed_at = timezone.now()

            subscriber.save(update_fields=[
                "is_active",
                "marketing_consent",
                "unsubscribed_at",
            ])

        return Response({
            "message": "You have been unsubscribed successfully."
        })






class MarketingPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 100


class MarketingSubscribersView(generics.ListAPIView):
    serializer_class = NewsletterSerializer
    permission_classes = [IsAdminUser]
    pagination_class = MarketingPagination

    def get_queryset(self):
        queryset = Newsletter.objects.all()

        search = self.request.query_params.get("search")

        status = self.request.query_params.get("status")

        consent = self.request.query_params.get("consent")

        if search:
            queryset = queryset.filter(email__icontains=search)

        if status == "active":
            queryset = queryset.filter(is_active=True)

        elif status == "inactive":
            queryset = queryset.filter(is_active=False)

        if consent == "yes":
            queryset = queryset.filter(marketing_consent=True)

        elif consent == "no":
            queryset = queryset.filter(marketing_consent=False)

        return queryset.order_by("-subscribed_at")


class MarketingEmailLogsView(generics.ListAPIView):
    serializer_class = EmailLogSerializer
    permission_classes = [IsAdminUser]
    pagination_class = MarketingPagination

    def get_queryset(self):
        queryset = EmailLog.objects.select_related("campaign").all()

        search = self.request.query_params.get("search")
        status = self.request.query_params.get("status")

        if search:
            queryset = queryset.filter(
                recipient__icontains=search
            ) | queryset.filter(
                campaign__subject__icontains=search
            )

        if status in ["sent", "failed"]:
            queryset = queryset.filter(status=status)

        return queryset.order_by("-created_at")
