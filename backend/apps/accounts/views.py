from django.conf import settings
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenRefreshView

from . import otp
from .serializers import LoginSerializer, RegisterSerializer, ResendOTPSerializer, UserSerializer, VerifyOTPSerializer


def auth_response(user, http_status):
    """Build the {user, access, refresh} payload returned by register and login."""
    refresh = RefreshToken.for_user(user)
    return Response(
        {"user": UserSerializer(user).data, "access": str(refresh.access_token), "refresh": str(refresh)},
        status=http_status,
    )


class RegisterView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []     # ignore any stale token the browser may send

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return auth_response(user, status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get_authenticate_header(self, request):
        # Without this header DRF answers a failed login with 403 instead of 401.
        return 'Bearer realm="api"'

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        if not settings.OTP_REQUIRED:
            return auth_response(user, status.HTTP_200_OK)
        # Password is right: send a one-time code. Tokens are only issued after the code is verified.
        challenge = otp.start_challenge(user, serializer.validated_data["channel"])
        return Response(otp.describe(challenge))


class VerifyOTPView(APIView):
    """Step 2 of login: exchange {challenge, code} for the JWT tokens."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = VerifyOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = otp.verify_code(serializer.validated_data["challenge"], serializer.validated_data["code"])
        return auth_response(user, status.HTTP_200_OK)


class ResendOTPView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = ResendOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        challenge = otp.resend_code(serializer.validated_data["challenge"])
        return Response(otp.describe(challenge))


class RefreshView(TokenRefreshView):
    authentication_classes = []


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            RefreshToken(request.data.get("refresh")).blacklist()   # token can't be used again
        except TokenError:
            return Response({"detail": "Invalid or expired refresh token."}, status=status.HTTP_400_BAD_REQUEST)
        return Response(status=status.HTTP_205_RESET_CONTENT)


class MeView(APIView):
    def get(self, request):
        return Response(UserSerializer(request.user).data)
