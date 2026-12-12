from rest_framework import serializers
from operations.models import (
    ExpenseRecord,
    ExpenseType,
    ManufacturedProduct,
    ManufacturingRecord,
    PurchaseRecord,
    RawMaterialLine,
    RawProduct,
)


class RawProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = RawProduct
        fields = ["id", "name"]


class ExpenseTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ExpenseType
        fields = ["id", "name"]


class PurchaseRecordSerializer(serializers.ModelSerializer):
    productId = serializers.CharField(source="product_id", allow_null=True)
    productName = serializers.SerializerMethodField()
    quantityKg = serializers.FloatField(source="quantity_kg")
    overallPrice = serializers.FloatField(source="overall_price")
    pricePerKg = serializers.FloatField(source="price_per_kg")
    nextPurchaseAfter = serializers.CharField(source="next_purchase_after")
    rateHikeAmount = serializers.FloatField(source="rate_hike_amount", allow_null=True)
    rateHikePercent = serializers.FloatField(source="rate_hike_percent", allow_null=True)
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = PurchaseRecord
        fields = [
            "id",
            "date",
            "productId",
            "productName",
            "quantity",
            "unit",
            "quantityKg",
            "overallPrice",
            "pricePerKg",
            "nextPurchaseAfter",
            "rateHikeAmount",
            "rateHikePercent",
            "createdAt",
        ]

    def get_productName(self, obj: PurchaseRecord) -> str:
        return obj.product.name if obj.product else (obj.product_name_snapshot or "Removed Product")


class RawMaterialLineSerializer(serializers.ModelSerializer):
    rawProductId = serializers.CharField(source="raw_product_id", allow_null=True)
    quantityUsed = serializers.FloatField(source="quantity_used")
    roastedPricePerKg = serializers.FloatField(source="roasted_price_per_kg")
    millingCost = serializers.FloatField(source="milling_cost")
    wastagePercent = serializers.FloatField(source="wastage_percent")

    class Meta:
        model = RawMaterialLine
        fields = [
            "id",
            "rawProductId",
            "quantityUsed",
            "unit",
            "roasted",
            "roastedPricePerKg",
            "millingCost",
            "dried",
            "wastagePercent",
        ]


class MaterialBreakdownSerializer(serializers.ModelSerializer):
    lineId = serializers.CharField(source="id")
    rawProductId = serializers.CharField(source="raw_product_id", allow_null=True)
    rawProductName = serializers.SerializerMethodField()
    inputQuantity = serializers.FloatField(source="quantity_used")
    inputQuantityKg = serializers.SerializerMethodField()
    usableQuantityKg = serializers.FloatField(source="usable_quantity_kg")
    lastPurchasePricePerKg = serializers.FloatField(source="last_purchase_price_per_kg")
    ingredientCost = serializers.FloatField(source="ingredient_cost")
    roastingCost = serializers.FloatField(source="roasting_cost")
    millingCost = serializers.FloatField(source="milling_cost")
    totalLineCost = serializers.FloatField(source="total_line_cost")
    wastagePercent = serializers.FloatField(source="wastage_percent")

    class Meta:
        model = RawMaterialLine
        fields = [
            "lineId",
            "rawProductId",
            "rawProductName",
            "inputQuantity",
            "unit",
            "inputQuantityKg",
            "usableQuantityKg",
            "lastPurchasePricePerKg",
            "ingredientCost",
            "roastingCost",
            "millingCost",
            "totalLineCost",
            "roasted",
            "dried",
            "wastagePercent",
        ]

    def get_rawProductName(self, obj: RawMaterialLine) -> str:
        return (
            obj.raw_product.name
            if obj.raw_product
            else (obj.raw_product_name_snapshot or "Removed Material")
        )

    def get_inputQuantityKg(self, obj: RawMaterialLine) -> float:
        return obj.quantity_used / 1000.0 if obj.unit == "Gram" else obj.quantity_used


class ManufacturedProductSerializer(serializers.ModelSerializer):
    materials = RawMaterialLineSerializer(many=True)
    materialBreakdown = MaterialBreakdownSerializer(source="materials", many=True)
    overallCostPrice = serializers.FloatField(source="overall_cost_price")
    overallQuantityKg = serializers.FloatField(source="overall_quantity_kg")
    costPerKg = serializers.FloatField(source="cost_per_kg")
    isRoasted = serializers.BooleanField(source="is_roasted")
    updatedAt = serializers.DateTimeField(source="updated_at")

    class Meta:
        model = ManufacturedProduct
        fields = [
            "id",
            "name",
            "materials",
            "overallCostPrice",
            "overallQuantityKg",
            "costPerKg",
            "isRoasted",
            "materialBreakdown",
            "updatedAt",
        ]


class ManufacturingRecordSerializer(serializers.ModelSerializer):
    manufacturedProductId = serializers.CharField(
        source="manufactured_product_id", allow_null=True
    )
    manufacturedProductName = serializers.SerializerMethodField()
    quantityUsed = serializers.FloatField(source="quantity_used")
    quantityUsedUnit = serializers.CharField(source="quantity_used_unit")
    quantityUsedKg = serializers.FloatField(source="quantity_used_kg")
    quantityManufactured = serializers.FloatField(source="quantity_manufactured")
    quantityManufacturedUnit = serializers.CharField(source="quantity_manufactured_unit")
    quantityManufacturedKg = serializers.FloatField(source="quantity_manufactured_kg")
    sellingPricePerKg = serializers.FloatField(source="selling_price_per_kg")
    nextManufactureAfterDays = serializers.IntegerField(
        source="next_manufacture_after_days"
    )
    overallCostPrice = serializers.FloatField(source="overall_cost_price")
    overallCostPerKg = serializers.FloatField(source="overall_cost_per_kg")
    rateHikeFromPreviousOverallCost = serializers.FloatField(
        source="rate_hike_from_previous_overall_cost", allow_null=True
    )
    profitPercentage = serializers.FloatField(source="profit_percentage")
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = ManufacturingRecord
        fields = [
            "id",
            "date",
            "manufacturedProductId",
            "manufacturedProductName",
            "quantityUsed",
            "quantityUsedUnit",
            "quantityUsedKg",
            "quantityManufactured",
            "quantityManufacturedUnit",
            "quantityManufacturedKg",
            "sellingPricePerKg",
            "nextManufactureAfterDays",
            "overallCostPrice",
            "overallCostPerKg",
            "rateHikeFromPreviousOverallCost",
            "profitPercentage",
            "createdAt",
        ]

    def get_manufacturedProductName(self, obj: ManufacturingRecord) -> str:
        return (
            obj.manufactured_product.name
            if obj.manufactured_product
            else (obj.manufactured_product_name_snapshot or "Removed Product")
        )


class ExpenseRecordSerializer(serializers.ModelSerializer):
    expenseTypeId = serializers.CharField(source="expense_type_id", allow_null=True)
    expenseTypeName = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = ExpenseRecord
        fields = [
            "id",
            "date",
            "expenseTypeId",
            "expenseTypeName",
            "spend",
            "createdAt",
        ]

    def get_expenseTypeName(self, obj: ExpenseRecord) -> str:
        return (
            obj.expense_type.name
            if obj.expense_type
            else (obj.expense_type_name_snapshot or "Removed Expense")
        )
