import re

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.validators import UnicodeUsernameValidator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import Q
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.validators import UniqueValidator

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    """Public user data (never includes the password)."""

    class Meta:
        model = User
        fields = ["id", "full_name", "username", "email", "phone", "is_staff", "date_joined"]
        read_only_fields = fields


def normalize_phone(value):
    """'98765 43210' -> '+919876543210'. A 10-digit number is treated as an Indian mobile number."""
    digits = re.sub(r"[\s\-()]", "", value)
    if re.fullmatch(r"[0-9]{10}", digits):
        digits = "+91" + digits
    if not re.fullmatch(r"\+[0-9]{8,15}", digits):
        raise serializers.ValidationError("Enter a valid phone number, for example 9876543210 or +919876543210.")
    return digits


class RegisterSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150)
    username = serializers.CharField(
        max_length=150,
        validators=[
            UnicodeUsernameValidator(),
            UniqueValidator(queryset=User.objects.all(), lookup="iexact", message="This username is already taken."),
        ],
    )
    email = serializers.EmailField(
        validators=[
            UniqueValidator(queryset=User.objects.all(), lookup="iexact", message="An account with this email already exists.")
        ]
    )
    phone = serializers.CharField(required=False, allow_blank=True, max_length=20)   # optional, for SMS codes
    password = serializers.CharField(write_only=True, style={"input_type": "password"})
    confirm_password = serializers.CharField(write_only=True, style={"input_type": "password"})

    def validate_phone(self, value):
        return normalize_phone(value) if value.strip() else ""

    def validate(self, attrs):
        if attrs["password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({"confirm_password": ["Passwords do not match."]})
        candidate = User(username=attrs["username"], email=attrs["email"], full_name=attrs["full_name"])
        try:
            validate_password(attrs["password"], user=candidate)   # Django's built-in password rules
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"password": list(exc.messages)})
        return attrs

    def create(self, validated_data):
        validated_data.pop("confirm_password")
        validated_data["email"] = validated_data["email"].lower()
        return User.objects.create_user(**validated_data)   # hashes the password


class LoginSerializer(serializers.Serializer):
    login = serializers.CharField()          # email OR username
    password = serializers.CharField(write_only=True)
    channel = serializers.ChoiceField(choices=["email", "phone"], default="email", required=False)   # where to send the code

    def validate(self, attrs):
        identifier = attrs["login"].strip()
        user = User.objects.filter(Q(username__iexact=identifier) | Q(email__iexact=identifier)).first()
        if user is None or not user.is_active or not user.check_password(attrs["password"]):
            raise AuthenticationFailed("Invalid login or password.")
        attrs["user"] = user
        return attrs


class VerifyOTPSerializer(serializers.Serializer):
    challenge = serializers.UUIDField()
    code = serializers.CharField(max_length=10)


class ResendOTPSerializer(serializers.Serializer):
    challenge = serializers.UUIDField()
