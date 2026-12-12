from datetime import date
from django.contrib.auth import authenticate
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.authtoken.models import Token
from rest_framework.response import Response
from rest_framework.views import APIView

from operations.models import (
    ExpenseRecord,
    ExpenseType,
    ManufacturedProduct,
    ManufacturingRecord,
    PurchaseRecord,
    RawMaterialLine,
    RawProduct,
    make_id,
)
from operations.serializers import (
    ExpenseRecordSerializer,
    ExpenseTypeSerializer,
    ManufacturedProductSerializer,
    ManufacturingRecordSerializer,
    PurchaseRecordSerializer,
    RawProductSerializer,
)
from operations.services import (
    recalculate_all_manufactured_products,
    recalculate_manufactured_product,
    recompute_purchase_rate_hikes,
    seed_sample_database,
    to_kg,
)


def build_bootstrap_payload() -> dict:
    raw_products = RawProduct.objects.all()
    expense_types = ExpenseType.objects.all()
    purchases = PurchaseRecord.objects.select_related("product").all()
    manufactured_products = ManufacturedProduct.objects.prefetch_related(
        "materials__raw_product"
    ).all()
    manufacturing_records = ManufacturingRecord.objects.select_related(
        "manufactured_product"
    ).all()
    expenses = ExpenseRecord.objects.select_related("expense_type").all()

    return {
        "version": 1,
        "rawProducts": RawProductSerializer(raw_products, many=True).data,
        "expenseTypes": ExpenseTypeSerializer(expense_types, many=True).data,
        "purchases": PurchaseRecordSerializer(purchases, many=True).data,
        "manufacturedProducts": ManufacturedProductSerializer(
            manufactured_products, many=True
        ).data,
        "manufacturingRecords": ManufacturingRecordSerializer(
            manufacturing_records, many=True
        ).data,
        "expenses": ExpenseRecordSerializer(expenses, many=True).data,
    }


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        seed_sample_database(force_reset=False)
        username = str(request.data.get("username", "")).strip()
        password = str(request.data.get("password", ""))

        if not username or not password:
            return Response(
                {"detail": "Username and password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = authenticate(username=username, password=password)
        if not user:
            return Response(
                {"detail": "Invalid username or password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        token, _ = Token.objects.get_or_create(user=user)
        return Response(
            {
                "token": token.key,
                "username": user.username,
                "loggedInAt": timezone.now().isoformat(),
            }
        )


class LogoutView(APIView):
    def post(self, request):
        Token.objects.filter(user=request.user).delete()
        return Response({"detail": "Logged out successfully."})


class MeView(APIView):
    def get(self, request):
        return Response(
            {
                "username": request.user.username,
                "loggedInAt": request.auth.created.isoformat()
                if request.auth
                else timezone.now().isoformat(),
            }
        )


class BootstrapView(APIView):
    def get(self, request):
        seed_sample_database(force_reset=False)
        return Response(build_bootstrap_payload())


class ResetSampleDataView(APIView):
    def post(self, request):
        seed_sample_database(force_reset=True)
        return Response(build_bootstrap_payload())


class RawProductListCreateView(APIView):
    def get(self, request):
        return Response(RawProductSerializer(RawProduct.objects.all(), many=True).data)

    def post(self, request):
        name = str(request.data.get("name", "")).strip()
        if not name:
            return Response(
                {"detail": "Product name is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        product = RawProduct.objects.create(id=make_id("raw"), name=name)
        return Response(RawProductSerializer(product).data, status=status.HTTP_201_CREATED)


class RawProductDetailView(APIView):
    def patch(self, request, pk: str):
        product = get_object_or_404(RawProduct, pk=pk)
        name = str(request.data.get("name", "")).strip()
        if not name:
            return Response(
                {"detail": "Product name is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        product.name = name
        product.save()
        PurchaseRecord.objects.filter(product=product).update(product_name_snapshot=name)
        recalculate_all_manufactured_products()
        return Response(RawProductSerializer(product).data)

    def delete(self, request, pk: str):
        product = get_object_or_404(RawProduct, pk=pk)
        PurchaseRecord.objects.filter(product=product).update(
            product_name_snapshot=product.name
        )
        RawMaterialLine.objects.filter(raw_product=product).update(
            raw_product_name_snapshot=product.name
        )
        product.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ExpenseTypeListCreateView(APIView):
    def get(self, request):
        return Response(
            ExpenseTypeSerializer(ExpenseType.objects.all(), many=True).data
        )

    def post(self, request):
        name = str(request.data.get("name", "")).strip()
        if not name:
            return Response(
                {"detail": "Expense type name is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        exp_type = ExpenseType.objects.create(id=make_id("exp"), name=name)
        return Response(
            ExpenseTypeSerializer(exp_type).data, status=status.HTTP_201_CREATED
        )


class ExpenseTypeDetailView(APIView):
    def patch(self, request, pk: str):
        exp_type = get_object_or_404(ExpenseType, pk=pk)
        name = str(request.data.get("name", "")).strip()
        if not name:
            return Response(
                {"detail": "Expense type name is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        exp_type.name = name
        exp_type.save()
        ExpenseRecord.objects.filter(expense_type=exp_type).update(
            expense_type_name_snapshot=name
        )
        return Response(ExpenseTypeSerializer(exp_type).data)

    def delete(self, request, pk: str):
        exp_type = get_object_or_404(ExpenseType, pk=pk)
        ExpenseRecord.objects.filter(expense_type=exp_type).update(
            expense_type_name_snapshot=exp_type.name
        )
        exp_type.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class PurchaseListCreateView(APIView):
    def get(self, request):
        purchases = PurchaseRecord.objects.select_related("product").all()
        return Response(PurchaseRecordSerializer(purchases, many=True).data)

    @transaction.atomic
    def post(self, request):
        date_str = str(request.data.get("date", "")).strip()
        product_id = str(request.data.get("productId", "")).strip()
        unit = str(request.data.get("unit", "KG"))
        next_purchase_after = str(request.data.get("nextPurchaseAfter", "14"))

        try:
            parsed_date = date.fromisoformat(date_str)
            quantity = float(request.data.get("quantity", 0))
            overall_price = float(request.data.get("overallPrice", 0))
        except (ValueError, TypeError):
            return Response(
                {"detail": "Invalid purchase date, quantity, or overall price."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if unit not in ("KG", "Gram"):
            return Response(
                {"detail": "Unit must be KG or Gram."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if next_purchase_after not in ("7", "14", "28", "never"):
            return Response(
                {"detail": "Invalid next purchase interval."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if quantity <= 0 or overall_price <= 0:
            return Response(
                {"detail": "Quantity and overall price must be greater than 0."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        raw_product = get_object_or_404(RawProduct, pk=product_id)
        qty_kg = to_kg(quantity, unit)
        price_per_kg = overall_price / qty_kg

        old_costs = {
            p.id: p.cost_per_kg for p in ManufacturedProduct.objects.all()
        }

        purchase = PurchaseRecord.objects.create(
            id=make_id("pur"),
            date=parsed_date,
            product=raw_product,
            product_name_snapshot=raw_product.name,
            quantity=quantity,
            unit=unit,
            quantity_kg=qty_kg,
            overall_price=overall_price,
            price_per_kg=price_per_kg,
            next_purchase_after=next_purchase_after,
        )

        recompute_purchase_rate_hikes(product_id=raw_product.id)
        purchase.refresh_from_db()

        updated_products = recalculate_all_manufactured_products()
        impacted = [
            {
                "id": prod.id,
                "name": prod.name,
                "previousCostPerKg": old_costs.get(prod.id, 0.0),
                "newCostPerKg": prod.cost_per_kg,
            }
            for prod in updated_products
            if prod.materials.filter(raw_product_id=raw_product.id).exists()
        ]

        return Response(
            {
                "savedPurchase": PurchaseRecordSerializer(purchase).data,
                "impactedProducts": impacted,
                "purchases": PurchaseRecordSerializer(
                    PurchaseRecord.objects.select_related("product").all(), many=True
                ).data,
                "manufacturedProducts": ManufacturedProductSerializer(
                    ManufacturedProduct.objects.prefetch_related(
                        "materials__raw_product"
                    ).all(),
                    many=True,
                ).data,
            },
            status=status.HTTP_201_CREATED,
        )


def _save_recipe_lines(
    product: ManufacturedProduct, materials_payload: list[dict]
) -> ManufacturedProduct:
    product.materials.all().delete()
    for item in materials_payload:
        raw_id = item.get("rawProductId")
        raw_obj = RawProduct.objects.filter(pk=raw_id).first()
        qty = float(item.get("quantityUsed", 0))
        unit = str(item.get("unit", "KG"))
        roasted = bool(item.get("roasted", False))
        roast_price = float(item.get("roastedPricePerKg", 0) or 0) if roasted else 0.0
        milling = float(item.get("millingCost", 0) or 0)
        dried = bool(item.get("dried", False))
        wastage = float(item.get("wastagePercent", 0) or 0) if dried else 0.0

        RawMaterialLine.objects.create(
            id=make_id("line"),
            manufactured_product=product,
            raw_product=raw_obj,
            raw_product_name_snapshot=raw_obj.name if raw_obj else "Removed Material",
            quantity_used=qty,
            unit=unit if unit in ("KG", "Gram") else "KG",
            roasted=roasted,
            roasted_price_per_kg=roast_price,
            milling_cost=milling,
            dried=dried,
            wastage_percent=wastage,
        )

    return recalculate_manufactured_product(product)


class ManufacturedProductListCreateView(APIView):
    def get(self, request):
        qs = ManufacturedProduct.objects.prefetch_related("materials__raw_product").all()
        return Response(ManufacturedProductSerializer(qs, many=True).data)

    @transaction.atomic
    def post(self, request):
        name = str(request.data.get("name", "")).strip()
        materials = request.data.get("materials", [])
        if not name or not isinstance(materials, list) or len(materials) == 0:
            return Response(
                {"detail": "Product name and at least one raw material line are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        prod = ManufacturedProduct.objects.create(id=make_id("mfg"), name=name)
        computed = _save_recipe_lines(prod, materials)
        return Response(
            ManufacturedProductSerializer(computed).data,
            status=status.HTTP_201_CREATED,
        )


class ManufacturedProductDetailView(APIView):
    def get(self, request, pk: str):
        prod = get_object_or_404(
            ManufacturedProduct.objects.prefetch_related("materials__raw_product"),
            pk=pk,
        )
        return Response(ManufacturedProductSerializer(prod).data)

    @transaction.atomic
    def put(self, request, pk: str):
        prod = get_object_or_404(ManufacturedProduct, pk=pk)
        name = str(request.data.get("name", "")).strip()
        materials = request.data.get("materials", [])
        if not name or not isinstance(materials, list) or len(materials) == 0:
            return Response(
                {"detail": "Product name and at least one raw material line are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        prod.name = name
        prod.save()
        ManufacturingRecord.objects.filter(manufactured_product=prod).update(
            manufactured_product_name_snapshot=name
        )
        computed = _save_recipe_lines(prod, materials)
        return Response(ManufacturedProductSerializer(computed).data)

    def delete(self, request, pk: str):
        prod = get_object_or_404(ManufacturedProduct, pk=pk)
        ManufacturingRecord.objects.filter(manufactured_product=prod).update(
            manufactured_product_name_snapshot=prod.name
        )
        prod.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ManufacturingRecordListCreateView(APIView):
    def get(self, request):
        qs = ManufacturingRecord.objects.select_related("manufactured_product").all()
        return Response(ManufacturingRecordSerializer(qs, many=True).data)

    @transaction.atomic
    def post(self, request):
        date_str = str(request.data.get("date", "")).strip()
        mfg_id = str(request.data.get("manufacturedProductId", "")).strip()
        used_unit = str(request.data.get("quantityUsedUnit", "KG"))
        mfg_unit = str(request.data.get("quantityManufacturedUnit", "KG"))

        try:
            parsed_date = date.fromisoformat(date_str)
            qty_used = float(request.data.get("quantityUsed", 0))
            qty_mfg = float(request.data.get("quantityManufactured", 0))
            selling_price = float(request.data.get("sellingPricePerKg", 0))
            next_days = int(request.data.get("nextManufactureAfterDays", 14))
        except (ValueError, TypeError):
            return Response(
                {"detail": "Invalid batch values."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if qty_used <= 0 or qty_mfg <= 0 or selling_price <= 0 or next_days < 0:
            return Response(
                {"detail": "Quantities and selling price must be positive."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        prod = get_object_or_404(ManufacturedProduct, pk=mfg_id)
        qty_used_kg = to_kg(qty_used, used_unit)
        qty_mfg_kg = to_kg(qty_mfg, mfg_unit)
        overall_cost_price = prod.overall_cost_price
        overall_cost_per_kg = (
            overall_cost_price / qty_mfg_kg if qty_mfg_kg > 0 else 0.0
        )

        prev_batch = (
            ManufacturingRecord.objects.filter(manufactured_product=prod)
            .order_by("-date", "-created_at")
            .first()
        )
        rate_hike = (
            overall_cost_price - prev_batch.overall_cost_price if prev_batch else None
        )
        profit_pct = (
            ((selling_price - overall_cost_per_kg) / selling_price) * 100.0
            if selling_price > 0
            else 0.0
        )

        record = ManufacturingRecord.objects.create(
            id=make_id("batch"),
            date=parsed_date,
            manufactured_product=prod,
            manufactured_product_name_snapshot=prod.name,
            quantity_used=qty_used,
            quantity_used_unit=used_unit if used_unit in ("KG", "Gram") else "KG",
            quantity_used_kg=qty_used_kg,
            quantity_manufactured=qty_mfg,
            quantity_manufactured_unit=mfg_unit if mfg_unit in ("KG", "Gram") else "KG",
            quantity_manufactured_kg=qty_mfg_kg,
            selling_price_per_kg=selling_price,
            next_manufacture_after_days=next_days,
            overall_cost_price=overall_cost_price,
            overall_cost_per_kg=overall_cost_per_kg,
            rate_hike_from_previous_overall_cost=rate_hike,
            profit_percentage=profit_pct,
        )

        return Response(
            ManufacturingRecordSerializer(record).data,
            status=status.HTTP_201_CREATED,
        )


class ExpenseListCreateView(APIView):
    def get(self, request):
        qs = ExpenseRecord.objects.select_related("expense_type").all()
        return Response(ExpenseRecordSerializer(qs, many=True).data)

    def post(self, request):
        date_str = str(request.data.get("date", "")).strip()
        exp_type_id = str(request.data.get("expenseTypeId", "")).strip()
        try:
            parsed_date = date.fromisoformat(date_str)
            spend = float(request.data.get("spend", 0))
        except (ValueError, TypeError):
            return Response(
                {"detail": "Invalid expense date or spend amount."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if spend <= 0:
            return Response(
                {"detail": "Spend amount must be greater than 0."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        exp_type = get_object_or_404(ExpenseType, pk=exp_type_id)
        record = ExpenseRecord.objects.create(
            id=make_id("e"),
            date=parsed_date,
            expense_type=exp_type,
            expense_type_name_snapshot=exp_type.name,
            spend=spend,
        )
        return Response(
            ExpenseRecordSerializer(record).data,
            status=status.HTTP_201_CREATED,
        )
