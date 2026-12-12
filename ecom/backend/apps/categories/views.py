
from rest_framework.viewsets import ModelViewSet

from .models import Category
from .serializers import CategorySerializer
from apps.products.permissions import IsAdminOrReadOnly


class CategoryViewSet(ModelViewSet):

    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        if self.request.user.is_authenticated and self.request.user.is_staff:
            return Category.objects.all()

        return Category.objects.filter(is_active=True)
