import uuid
from django.db import models
from django.utils import timezone


def make_id(prefix: str) -> str:
    return f"{prefix}-{uuid.uuid4().hex[:8]}"


class RawProduct(models.Model):
    id = models.CharField(max_length=64, primary_key=True)
    name = models.CharField(max_length=255)

    class Meta:
        ordering = ["name"]

    def __str__(self) -> str:
        return self.name


class ExpenseType(models.Model):
    id = models.CharField(max_length=64, primary_key=True)
    name = models.CharField(max_length=255)

    class Meta:
        ordering = ["name"]

    def __str__(self) -> str:
        return self.name


class PurchaseRecord(models.Model):
    id = models.CharField(max_length=64, primary_key=True)
    date = models.DateField()
    product = models.ForeignKey(
        RawProduct,
        on_delete=models.SET_NULL,
        null=True,
        related_name="purchases",
    )
    product_name_snapshot = models.CharField(max_length=255, blank=True, default="")
    quantity = models.FloatField()
    unit = models.CharField(max_length=10, default="KG")
    quantity_kg = models.FloatField()
    overall_price = models.FloatField()
    price_per_kg = models.FloatField()
    next_purchase_after = models.CharField(max_length=10, default="14")
    rate_hike_amount = models.FloatField(null=True, blank=True)
    rate_hike_percent = models.FloatField(null=True, blank=True)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["date", "created_at"]


class ManufacturedProduct(models.Model):
    id = models.CharField(max_length=64, primary_key=True)
    name = models.CharField(max_length=255)
    overall_cost_price = models.FloatField(default=0)
    overall_quantity_kg = models.FloatField(default=0)
    cost_per_kg = models.FloatField(default=0)
    is_roasted = models.BooleanField(default=False)
    updated_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["name"]

    def __str__(self) -> str:
        return self.name


class RawMaterialLine(models.Model):
    id = models.CharField(max_length=64, primary_key=True)
    manufactured_product = models.ForeignKey(
        ManufacturedProduct,
        on_delete=models.CASCADE,
        related_name="materials",
    )
    raw_product = models.ForeignKey(
        RawProduct,
        on_delete=models.SET_NULL,
        null=True,
        related_name="recipe_lines",
    )
    raw_product_name_snapshot = models.CharField(max_length=255, blank=True, default="")
    quantity_used = models.FloatField()
    unit = models.CharField(max_length=10, default="KG")
    roasted = models.BooleanField(default=False)
    roasted_price_per_kg = models.FloatField(default=0)
    milling_cost = models.FloatField(default=0)
    dried = models.BooleanField(default=False)
    wastage_percent = models.FloatField(default=0)

    # Stored calculation fields
    usable_quantity_kg = models.FloatField(default=0)
    last_purchase_price_per_kg = models.FloatField(default=0)
    ingredient_cost = models.FloatField(default=0)
    roasting_cost = models.FloatField(default=0)
    total_line_cost = models.FloatField(default=0)


class ManufacturingRecord(models.Model):
    id = models.CharField(max_length=64, primary_key=True)
    date = models.DateField()
    manufactured_product = models.ForeignKey(
        ManufacturedProduct,
        on_delete=models.SET_NULL,
        null=True,
        related_name="batches",
    )
    manufactured_product_name_snapshot = models.CharField(
        max_length=255, blank=True, default=""
    )
    quantity_used = models.FloatField()
    quantity_used_unit = models.CharField(max_length=10, default="KG")
    quantity_used_kg = models.FloatField()
    quantity_manufactured = models.FloatField()
    quantity_manufactured_unit = models.CharField(max_length=10, default="KG")
    quantity_manufactured_kg = models.FloatField()
    selling_price_per_kg = models.FloatField()
    next_manufacture_after_days = models.IntegerField(default=14)
    overall_cost_price = models.FloatField()
    overall_cost_per_kg = models.FloatField()
    rate_hike_from_previous_overall_cost = models.FloatField(null=True, blank=True)
    profit_percentage = models.FloatField()
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["date", "created_at"]


class ExpenseRecord(models.Model):
    id = models.CharField(max_length=64, primary_key=True)
    date = models.DateField()
    expense_type = models.ForeignKey(
        ExpenseType,
        on_delete=models.SET_NULL,
        null=True,
        related_name="expenses",
    )
    expense_type_name_snapshot = models.CharField(max_length=255, blank=True, default="")
    spend = models.FloatField()
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["date", "created_at"]
