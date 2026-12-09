from rest_framework import serializers
from django.contrib.auth import get_user_model

from django.contrib.auth import authenticate
from rest_framework import serializers

from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.tokens import RefreshToken

User = get_user_model()

class CustomLoginSerializer(TokenObtainPairSerializer):

    @classmethod
    def get_token(cls, user):

        token = super().get_token(user)

        token["role"] = user.role

        return token

    def validate(self, attrs):

        data = super().validate(attrs)

        data["user"] = {
            "id": self.user.id,
            "email": self.user.email,
            "first_name": self.user.first_name,
            "last_name": self.user.last_name,
            "role": self.user.role,
        }

        return data





class EmployeeRegisterSerializer(serializers.ModelSerializer):

    password = serializers.CharField(
        write_only=True,
        min_length=8
    )

    class Meta:

        model = User

        fields = [
            "id",
            "email",
            "password",
            "first_name",
            "last_name",
        ]

    def create(self, validated_data):

        return User.objects.create_user(
            **validated_data,
            role=User.Role.EMPLOYEE
        )


class EmployerRegisterSerializer(serializers.ModelSerializer):

    password = serializers.CharField(
        write_only=True,
        min_length=8
    )

    class Meta:

        model = User

        fields = [
            "id",
            "email",
            "password",
            "first_name",
            "last_name",
        ]

    def create(self, validated_data):

        return User.objects.create_user(
            **validated_data,
            role=User.Role.EMPLOYER
        )