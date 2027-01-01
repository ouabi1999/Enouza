
from django.contrib.auth.tokens import default_token_generator
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.core.mail import send_mail
from django.conf import settings
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.views import APIView
from ..serializer import UserSerializer, UserCreateSerializer, UserLoginSerializer, UserUpdateSerializer,  UpdatePasswordSerializer
from ..models import Users
from django.contrib.auth import get_user_model, login, logout, authenticate
import logging

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.utils.encoding import force_str
from rest_framework.permissions import AllowAny


import os
from django.views import View
from pathlib import Path

logger = logging.getLogger(__name__)

User = get_user_model()
class UsersList(APIView):
    def get(self, request, format=None):
        users_data = Users.objects.all()
        serializer = UserSerializer(users_data, many=True)
        return Response(serializer.data)
    
class Auth(generics.RetrieveAPIView):
    queryset = Users.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]
    def get_object(self):
        #tasks = self.request.user.task_set.all()
        return self.request.user
    
    

    
    
class RegisterView(generics.CreateAPIView):
    queryset = Users.objects.all()
    serializer_class = UserCreateSerializer

    def create(self, request, *args, **kwargs):
        response = super().create(request, *args, **kwargs)

        # If the registration is successful, generate JWT tokens and include them in the response
        if response.status_code == status.HTTP_201_CREATED:
            user = Users.objects.get(email=request.data['email'])
            refresh = RefreshToken.for_user(user)
            access_token = str(refresh.access_token)
            refresh_token = str(refresh)

            response.data['access_token'] = access_token
            response.data['refresh_token'] = refresh_token

        return response
    
    
    
class LoginView(generics.CreateAPIView):
    queryset = Users.objects.all()

    def post(self, request, *args, **kwargs):
        serializer = UserLoginSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.validated_data["user"]
            
            refresh = RefreshToken.for_user(user)
            
                
            return Response({
                'access_token': str(refresh.access_token),
                'refresh_token': str(refresh),
            })
        else:
            return Response(serializer.errors, status=400)
        

class LogoutView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, *args, **kwargs):
        
        logout(request)
        return Response({'message': 'Logout successful',"status":200 })
    
        """ refresh_token = request.data.get('refresh_token')
        print(refresh_token)
        try:
            token = RefreshToken(refresh_token)
            token.blacklist()
            return Response({'detail': 'Successfully logged out.'})
        except Exception as e:
            return Response({'detail': 'Invalid refresh token.'}, status=400)
        """








class PasswordResetView(APIView):
    """
    Request a password reset email.
    """

    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email", "").strip()

        if not email:
            return Response(
                {"error": "Please provide an email address."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.filter(
            email__iexact=email,
            is_active=True
        ).first()

        if user:
            uidb64 = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)

            reset_link = (
                f"{settings.FRONTEND_URL.rstrip('/')}"
                f"/password-reset/{uidb64}/{token}/"
            )

            try:
                send_mail(
                    subject="Reset Your ENOUZA Password",
                    message=(
                        "We received a request to reset your ENOUZA password.\n\n"
                        f"Use the following link to reset your password:\n\n"
                        f"{reset_link}\n\n"
                        "If you did not request this, you can safely ignore "
                        "this email."
                    ),
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    recipient_list=[user.email],
                    fail_silently=False,
                )
            except Exception:
                logger.exception("Password reset email could not be sent.")

        # Same response whether the email exists or not.
        return Response(
            {
                "message": (
                    "If an account exists with that email address, "
                    "you will receive a password reset link shortly."
                )
            },
            status=status.HTTP_200_OK,
        )


class PasswordResetConfirmView(APIView):
    """
    Validate the reset token and update the user's password.
    """

    permission_classes = [AllowAny]

    def post(self, request, uidb64, token):
        password = request.data.get("password")

        if not password:
            return Response(
                {"error": "Please provide a new password."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            uid = force_str(urlsafe_base64_decode(uidb64))
            user = User.objects.get(pk=uid, is_active=True)
        except (
            TypeError,
            ValueError,
            OverflowError,
            User.DoesNotExist,
        ):
            return Response(
                {"error": "This password reset link is invalid or has expired."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not default_token_generator.check_token(user, token):
            return Response(
                {"error": "This password reset link is invalid or has expired."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            validate_password(password, user=user)
        except ValidationError as error:
            return Response(
                {"error": error.messages[0]},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.set_password(password)
        user.save(update_fields=["password"])

        return Response(
            {"message": "Your password has been reset successfully."},
            status=status.HTTP_200_OK,
        )


class UpdateUserView(generics.CreateAPIView):
    queryset = Users.objects.all()
    permission_classes = (IsAuthenticated,)

    def put(self, request, pk=None, *args, **kwargs):
        try:
            user_to_update = Users.objects.get(id=pk)
        except Users.DoesNotExist:
            return Response({'detail': 'User with this email does not exist.'}, status=400)
        
        serializer = UserUpdateSerializer(user_to_update, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        else:
            return Response(serializer.errors, status=400)
        
class UpdateUserPasswordView(generics.CreateAPIView):
    queryset = Users.objects.all()
    permission_classes = (IsAuthenticated,)

    def put(self, request, pk=None):
        user = request.user
        serializer = UpdatePasswordSerializer(data=request.data)
        serializer_class = UserSerializer(user)

        if serializer.is_valid():
            old_password = serializer.validated_data['old_password']
            new_password = serializer.validated_data['new_password']

            # Verify the old password
            if not user.check_password(old_password):
                return Response({"error": "Old password is incorrect."}, status=status.HTTP_400_BAD_REQUEST)

            # Set and save the new password
            user.set_password(new_password)
            user.save()

            return Response(serializer_class.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
