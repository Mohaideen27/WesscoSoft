from django.urls import path

from rest_framework_simplejwt.views import TokenVerifyView
from .views import RefreshCookieView

from .views import LoginView,LogoutView

from .views import (EmployeeRegisterView,EmployerRegisterView)

from  .views import (EmployeeDashboardView,EmployerDashboardView,AdminDashboardView)

urlpatterns = [

    path("employee/dashboard/",EmployeeDashboardView.as_view()),
    path("employer/dashboard/",EmployerDashboardView.as_view()),
    path("admin/dashboard/", AdminDashboardView.as_view()),

    path("token/refresh/", RefreshCookieView.as_view()),
    path( "token/verify/", TokenVerifyView.as_view(), name="token-verify"),

    path("register/employee/", EmployeeRegisterView.as_view(), name="employee-register"),
    path("register/employer/",EmployerRegisterView.as_view(),name="employer-register"),

    path("logout/", LogoutView.as_view()),
    path("login/",LoginView.as_view(),name="login"),

]