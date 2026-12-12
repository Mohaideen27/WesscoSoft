
from rest_framework.viewsets import ModelViewSet
from rest_framework.parsers import MultiPartParser, FormParser
from django_filters import rest_framework as filters

from .models import Product, ProductImage, ProductVariant
from .serializers import (
    ProductSerializer,
    ProductImageSerializer,
    ProductVariantSerializer,
)
from .permissions import IsAdminOrReadOnly

class ProductFilter(filters.FilterSet):

    min_price = filters.NumberFilter(
        field_name="price",
        lookup_expr="gte"
    )

    max_price = filters.NumberFilter(
        field_name="price",
        lookup_expr="lte"
    )

    class Meta:
        model = Product
        fields = [
            "category",
            "is_featured",
            "status",
            "min_price",
            "max_price",
        ]
class ProductViewSet(ModelViewSet):

    serializer_class = ProductSerializer
    permission_classes = [IsAdminOrReadOnly]

    lookup_field = "slug"

    queryset = Product.objects.select_related(
        "category"
    ).prefetch_related(
        "images",
        "variants"
    )

    filterset_fields = [
        "category",
        "is_featured",
        "status",
    ]

    search_fields = [
        "name",
        "description",
        "short_description",
        "sku",
    ]

    ordering_fields = [
        "price",
        "created_at",
        "name",
    ]

    ordering = ["-created_at"]

    def get_queryset(self):
        queryset = super().get_queryset()

        if self.request.user.is_authenticated and self.request.user.is_staff:
            return queryset

        return queryset.filter(status="published")


class ProductImageViewSet(ModelViewSet):

    serializer_class = ProductImageSerializer
    permission_classes = [IsAdminOrReadOnly]

    parser_classes = [
        MultiPartParser,
        FormParser,
    ]

    queryset = ProductImage.objects.select_related("product")


class ProductVariantViewSet(ModelViewSet):

    serializer_class = ProductVariantSerializer
    permission_classes = [IsAdminOrReadOnly]

    queryset = ProductVariant.objects.select_related("product")
