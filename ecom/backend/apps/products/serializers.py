
from rest_framework import serializers
from .models import Product, ProductImage, ProductVariant


class ProductImageSerializer(serializers.ModelSerializer):

    class Meta:
        model = ProductImage
        fields = [
            "id",
            "product",
            "image",
            "alt_text",
            "is_primary",
        ]
        read_only_fields = ["id"]


class ProductVariantSerializer(serializers.ModelSerializer):

    class Meta:
        model = ProductVariant
        fields = [
            "id",
            "product",
            "sku",
            "size",
            "color",
            "price",
            "stock",
            "is_active",
        ]
        read_only_fields = ["id"]


class ProductSerializer(serializers.ModelSerializer):

    images = ProductImageSerializer(many=True, read_only=True)

    variants = serializers.SerializerMethodField()

    category_name = serializers.CharField(
        source="category.name",
        read_only=True
    )

    is_in_stock = serializers.BooleanField(read_only=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "slug",
            "sku",
            "category",
            "category_name",
            "description",
            "short_description",
            "price",
            "compare_at_price",
            "stock",
            "is_in_stock",
            "is_featured",
            "status",
            "images",
            "variants",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "slug",
            "created_at",
            "updated_at",
        ]

    def get_variants(self, obj):
        variants = obj.variants.filter(is_active=True)

        return ProductVariantSerializer(
            variants,
            many=True
        ).data

    def validate(self, attrs):
        price = attrs.get(
            "price",
            getattr(self.instance, "price", None)
        )

        compare_price = attrs.get(
            "compare_at_price",
            getattr(self.instance, "compare_at_price", None)
        )

        if price is not None and price <= 0:
            raise serializers.ValidationError({
                "price": "Price must be greater than zero."
            })

        if compare_price is not None:
            if price is None or compare_price <= price:
                raise serializers.ValidationError({
                    "compare_at_price": (
                        "Compare-at price must be greater than the selling price."
                    )
                })

        return attrs
