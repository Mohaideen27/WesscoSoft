from django.urls import path
from operations.views import (
    BootstrapView,
    ExpenseListCreateView,
    ExpenseTypeDetailView,
    ExpenseTypeListCreateView,
    LoginView,
    LogoutView,
    ManufacturedProductDetailView,
    ManufacturedProductListCreateView,
    ManufacturingRecordListCreateView,
    MeView,
    PurchaseListCreateView,
    RawProductDetailView,
    RawProductListCreateView,
    ResetSampleDataView,
)

urlpatterns = [
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path("auth/me/", MeView.as_view(), name="auth-me"),
    path("bootstrap/", BootstrapView.as_view(), name="bootstrap"),
    path("reset-sample-data/", ResetSampleDataView.as_view(), name="reset-sample-data"),
    path("raw-products/", RawProductListCreateView.as_view(), name="raw-products"),
    path("raw-products/<str:pk>/", RawProductDetailView.as_view(), name="raw-product-detail"),
    path("expense-types/", ExpenseTypeListCreateView.as_view(), name="expense-types"),
    path("expense-types/<str:pk>/", ExpenseTypeDetailView.as_view(), name="expense-type-detail"),
    path("purchases/", PurchaseListCreateView.as_view(), name="purchases"),
    path(
        "manufactured-products/",
        ManufacturedProductListCreateView.as_view(),
        name="manufactured-products",
    ),
    path(
        "manufactured-products/<str:pk>/",
        ManufacturedProductDetailView.as_view(),
        name="manufactured-product-detail",
    ),
    path(
        "manufacturing-records/",
        ManufacturingRecordListCreateView.as_view(),
        name="manufacturing-records",
    ),
    path("expenses/", ExpenseListCreateView.as_view(), name="expenses"),
]
