from django.conf import settings
from django.conf.urls.static import static

from django.urls import path, include
from . import views
from rest_framework.routers import DefaultRouter

from django.views.generic import TemplateView
from .apiViews import (
    authView,
    stripeChechout,
    productView,
    ordersView,
    chatView,
    aliExpressView,
    displayView,
    aliBabaView,
    BulkCreateRatingsView,
    shoppingCartView,
)

router = DefaultRouter()
urlpatterns = [
    path("", include(router.urls)),
    path("index", views.index, name="mainView"),
    path("register/", authView.RegisterView.as_view(), name="register"),
    path("login/", authView.LoginView.as_view(), name="login"),
    path("logout/", authView.LogoutView.as_view(), name="logout"),
    path("auth/", authView.Auth.as_view(), name="auth"),
    path(
        "password-reset/", authView.PasswordResetView.as_view(), name="password-reset"
    ),
    path(
        "password-reset/confirm/<str:uidb64>/<str:token>/",
        authView.PasswordResetConfirmView.as_view(),
        name="password-reset-confirm",
    ),
    # path('', index, name='HomePageView'),
    # path('', TemplateView.as_view(template_name='static/index.html')),
    path(
        "create-payment-intent/",
        stripeChechout.CreatePaymentIntentView.as_view(),
        name="create_payment_intent",
    ),
    path("webhook/", stripeChechout.StripeWebhookView.as_view(), name="handel_webhook"),
    path("product-api/", productView.ProductView.as_view(), name="product-api"),
    path(
        "product/<str:pk>/",
        productView.ProductDetailsView.as_view(),
        name="product-details",
    ),
    path(
        "get_dashboard_products/",
        productView.DashboardProductsView.as_view(),
        name="get_dashboard_products",
    ),
    path("create-order/", ordersView.OrderCreateView.as_view(), name="create-order"),
    path("ratings/", productView.RatingView.as_view(), name="set-ratings"),
    path(
        "get_user_orders/<str:pk>/",
        ordersView.OrdersView.as_view(),
        name="get_user_orders",
    ),
    path(
        "update-user/<str:pk>/",
        authView.UpdateUserView.as_view(),
        name="update_user_info",
    ),
    path(
        "update-user-password/<str:pk>/",
        authView.UpdateUserPasswordView.as_view(),
        name="update_user_password",
    ),
    path("contact-us/", chatView.ContactUsView.as_view(), name="contact-us"),
    path(
        "subscribe-newsletter/",
        chatView.NewsLetterView.as_view(),
        name="subscribe-newsletter",
    ),
    path(
        "aliexpress/product/<int:product_id>/",
        aliExpressView.AliExpressProductView.as_view(),
        name="aliexpress_product",
    ),
    path(
        "aliexpress/token/",
        aliExpressView.AliExpressTokenView.as_view(),
        name="aliexpress-token",
    ),
    path(
        "aliexpress/token/refresh/",
        aliExpressView.AliExpressRefreshTokenView.as_view(),
        name="aliexpress-token-refresh",
    ),
    path(
        "alibaba/token/",
        aliBabaView.AlibabaAuthView.as_view(),
        name="aliebaba-token",
    ),
    path(
        "alibaba/token/refresh/",
        aliBabaView.AlibabaAuthView.as_view(),
        name="alibab-refresh",
    ),
    # urls.py
    path("products/hero/", productView.HeroProductView.as_view(), name="product-hero"),
    path(
        "product-search/",
        productView.ProductFilterView.as_view(),
        name="product-search",
    ),
    path("displayInfo/", displayView.DisplayInfoAPIView.as_view(), name="displayInfo"),
    path(
        "product_ratings",
        productView.ProductRatingsView.as_view(),
        name="productratings",
    ),
    path(
        "marketing/campaigns/",
        chatView.EmailCampaignListCreateView.as_view(),
        name="marketing-campaigns",
    ),
    path(
        "marketing/campaigns/<int:pk>/",
        chatView.EmailCampaignDetailView.as_view(),
        name="marketing-campaign-detail",
    ),
    path(
        "marketing/campaigns/<int:pk>/send/",
        chatView.SendEmailCampaignView.as_view(),
        name="send-email-campaign",
    ),
    path(
        "marketing/campaigns/<int:pk>/stats/",
        chatView.EmailCampaignStatsView.as_view(),
        name="email-campaign-stats",
    ),
    path(
        "marketing/unsubscribe/<str:token>/",
        chatView.UnsubscribeNewsletterView.as_view(),
        name="unsubscribe-newsletter",
    ),
    path(
        "marketing/overview/stats/",
        chatView.EmailMarketingOverviewStatsView.as_view(),
        name="email-marketing-overview-stats",
    ),
    path(
        "marketing/subscribers/",
        chatView.MarketingSubscribersView.as_view(),
        name="marketing-subscribers",
    ),
    path(
        "marketing/logs/",
        chatView.MarketingEmailLogsView.as_view(),
        name="marketing-email-logs",
    ),
    path(
        "ratings/bulk-create/",
        BulkCreateRatingsView.BulkCreateRatingsView.as_view(),
        name="bulk_create_ratings",
    ),
    
    path(
    "cart/synchronize/",
    shoppingCartView.CartSynchronizeView.as_view(),
    name="cart-synchronize",
),
]
