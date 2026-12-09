from django.conf import settings

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from rest_framework.permissions import AllowAny
from rest_framework.permissions import IsAuthenticated

from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.exceptions import InvalidToken
from rest_framework_simplejwt.tokens import RefreshToken

from django.views.decorators.csrf import csrf_protect
from django.utils.decorators import method_decorator

from .serializers import (EmployeeRegisterSerializer, EmployerRegisterSerializer)
from .serializers import CustomLoginSerializer

from .permissions import (IsEmployee, IsEmployer,IsAdmin)

class EmployeeDashboardView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsEmployee
    ]

    def get(self, request):

        return Response({

            "message": "Welcome to Employee Dashboard",

            "user": request.user.email,

            "role": request.user.role

        })

class EmployerDashboardView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsEmployer
    ]

    def get(self, request):

        return Response({

            "message": "Welcome to Employer Dashboard",

            "user": request.user.email,

            "role": request.user.role

        })

class AdminDashboardView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsAdmin
    ]

    def get(self, request):

        return Response({

            "message": "Welcome to Admin Dashboard",

            "user": request.user.email,

            "role": request.user.role

        })



@method_decorator(csrf_protect, name="dispatch")
class LogoutView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        refresh_token = request.COOKIES.get(
            "refresh_token"
        )

        if refresh_token:

            try:

                token = RefreshToken(refresh_token)

                token.blacklist()

            except Exception:
                pass

        response = Response(
            {"message": "Logged out successfully"}
        )

        response.delete_cookie(
            key="refresh_token",
            path="/api/accounts/"
        )

        return response


@method_decorator(csrf_protect, name="dispatch")
class RefreshCookieView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        refresh_token = request.COOKIES.get(
            "refresh_token"
        )

        if not refresh_token:

            return Response(
                {"detail": "Refresh token missing"},
                status=status.HTTP_401_UNAUTHORIZED
            )

        serializer = TokenRefreshSerializer(
            data={"refresh": refresh_token}
        )

        try:

            serializer.is_valid(raise_exception=True)

        except InvalidToken:

            return Response(
                {"detail": "Session expired. Please log in again."},
                status=status.HTTP_401_UNAUTHORIZED
            )

        data = serializer.validated_data

        response = Response({
            "access": data["access"]
        })

        if "refresh" in data:

            response.set_cookie(
                key="refresh_token",
                value=data["refresh"],
                httponly=True,
                secure=not settings.DEBUG,
                samesite="Lax",
                max_age=86400,
                path="/api/accounts/"
            )

        return response

class LoginView(TokenObtainPairView):

    serializer_class = CustomLoginSerializer

    def post(self, request, *args, **kwargs):

        response = super().post(
            request,
            *args,
            **kwargs
        )

        if response.status_code == 200:

            refresh_token = response.data.pop("refresh")

            response.set_cookie(
                key="refresh_token",
                value=refresh_token,
                httponly=True,
                secure=not settings.DEBUG,
                samesite="Lax",
                max_age=86400,
                path="/api/accounts/"
            )

        return response


class EmployeeRegisterView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        serializer = EmployeeRegisterSerializer(
            data=request.data
        )

        if serializer.is_valid():

            serializer.save()

            return Response(
                {
                    "message": "Employee registered successfully"
                },
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


class EmployerRegisterView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        serializer = EmployerRegisterSerializer(
            data=request.data
        )

        if serializer.is_valid():

            serializer.save()

            return Response(
                {
                    "message": "Employer registered successfully"
                },
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )