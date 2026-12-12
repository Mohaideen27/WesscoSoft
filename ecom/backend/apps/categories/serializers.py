
from rest_framework import serializers
from .models import Category


class CategorySerializer(serializers.ModelSerializer):

    children = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = [
            "id",
            "name",
            "slug",
            "parent",
            "description",
            "image",
            "is_active",
            "children",
        ]
        read_only_fields = ["slug"]

    def get_children(self, obj):
        children = obj.children.filter(is_active=True)

        return CategorySerializer(
            children,
            many=True,
            context=self.context
        ).data
