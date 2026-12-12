from datetime import datetime, timedelta
from django.contrib.auth.models import User
from django.db import transaction
from django.utils import timezone

from operations.models import (
    ExpenseRecord,
    ExpenseType,
    ManufacturedProduct,
    ManufacturingRecord,
    PurchaseRecord,
    RawMaterialLine,
    RawProduct,
)


def to_kg(quantity: float, unit: str) -> float:
    return quantity / 1000.0 if unit == "Gram" else float(quantity)


def recompute_purchase_rate_hikes(product_id: str | None = None) -> None:
    qs = PurchaseRecord.objects.all().order_by("date", "created_at")
    if product_id:
        qs = qs.filter(product_id=product_id)

    last_price_by_product: dict[str, float] = {}
    to_update: list[PurchaseRecord] = []

    for purchase in qs:
        pid = purchase.product_id or purchase.product_name_snapshot
        prev_price = last_price_by_product.get(pid)
        if prev_price is not None:
            purchase.rate_hike_amount = purchase.price_per_kg - prev_price
            purchase.rate_hike_percent = (
                ((purchase.price_per_kg - prev_price) / prev_price) * 100.0
                if prev_price > 0
                else None
            )
        else:
            purchase.rate_hike_amount = None
            purchase.rate_hike_percent = None
        last_price_by_product[pid] = purchase.price_per_kg
        to_update.append(purchase)

    if to_update:
        PurchaseRecord.objects.bulk_update(
            to_update, ["rate_hike_amount", "rate_hike_percent"]
        )


def get_last_purchase_price_per_kg(raw_product_id: str | None) -> float:
    if not raw_product_id:
        return 0.0
    latest = (
        PurchaseRecord.objects.filter(product_id=raw_product_id)
        .order_by("-date", "-created_at")
        .first()
    )
    return latest.price_per_kg if latest else 0.0


def recalculate_manufactured_product(product: ManufacturedProduct) -> ManufacturedProduct:
    lines = list(product.materials.select_related("raw_product").all())
    overall_cost = 0.0
    overall_qty_kg = 0.0
    is_roasted = False

    for line in lines:
        input_qty_kg = to_kg(line.quantity_used, line.unit)
        wastage = (
            min(max(line.wastage_percent or 0.0, 0.0), 99.9) if line.dried else 0.0
        )
        usable_qty_kg = input_qty_kg * (1.0 - wastage / 100.0)
        last_price = get_last_purchase_price_per_kg(line.raw_product_id)

        ingredient_cost = input_qty_kg * last_price
        roasting_cost = (
            input_qty_kg * (line.roasted_price_per_kg or 0.0) if line.roasted else 0.0
        )
        milling_cost = line.milling_cost or 0.0
        total_line_cost = ingredient_cost + roasting_cost + milling_cost

        line.wastage_percent = wastage
        line.usable_quantity_kg = usable_qty_kg
        line.last_purchase_price_per_kg = last_price
        line.ingredient_cost = ingredient_cost
        line.roasting_cost = roasting_cost
        line.total_line_cost = total_line_cost
        if line.raw_product:
            line.raw_product_name_snapshot = line.raw_product.name
        line.save()

        overall_cost += total_line_cost
        overall_qty_kg += usable_qty_kg
        if line.roasted:
            is_roasted = True

    product.overall_cost_price = overall_cost
    product.overall_quantity_kg = overall_qty_kg
    product.cost_per_kg = overall_cost / overall_qty_kg if overall_qty_kg > 0 else 0.0
    product.is_roasted = is_roasted
    product.updated_at = timezone.now()
    product.save()
    return product


def recalculate_all_manufactured_products() -> list[ManufacturedProduct]:
    updated: list[ManufacturedProduct] = []
    for prod in ManufacturedProduct.objects.prefetch_related("materials__raw_product"):
        updated.append(recalculate_manufactured_product(prod))
    return updated


def ensure_admin_user() -> None:
    user, created = User.objects.get_or_create(
        username="admin",
        defaults={"is_staff": True, "is_superuser": True},
    )
    if created or not user.check_password("adminStrong123!"):
        user.set_password("adminStrong123!")
        user.is_staff = True
        user.is_superuser = True
        user.save()


@transaction.atomic
def seed_sample_database(force_reset: bool = False) -> None:
    ensure_admin_user()

    if not force_reset and (
        RawProduct.objects.exists()
        or PurchaseRecord.objects.exists()
        or ManufacturedProduct.objects.exists()
        or ExpenseRecord.objects.exists()
    ):
        return

    if force_reset:
        ExpenseRecord.objects.all().delete()
        ManufacturingRecord.objects.all().delete()
        RawMaterialLine.objects.all().delete()
        ManufacturedProduct.objects.all().delete()
        PurchaseRecord.objects.all().delete()
        ExpenseType.objects.all().delete()
        RawProduct.objects.all().delete()

    today = timezone.localdate()

    def date_days_ago(days_ago: int):
        return today - timedelta(days=days_ago)

    raw_defs = [
        ("raw-ragi", "Finger Millet (Ragi)"),
        ("raw-bajra", "Pearl Millet (Bajra)"),
        ("raw-foxtail", "Foxtail Millet"),
        ("raw-turmeric", "Organic Turmeric"),
        ("raw-pepper", "Black Pepper"),
        ("raw-cardamom", "Green Cardamom"),
        ("raw-jaggery", "Organic Jaggery"),
    ]
    raw_map = {
        rid: RawProduct.objects.create(id=rid, name=name) for rid, name in raw_defs
    }

    expense_defs = [
        ("exp-power", "Electricity & Power"),
        ("exp-pack", "Packaging Materials"),
        ("exp-transport", "Transport & Logistics"),
        ("exp-maint", "Machinery Maintenance"),
        ("exp-labor", "Labor & Milling"),
    ]
    exp_map = {
        eid: ExpenseType.objects.create(id=eid, name=name)
        for eid, name in expense_defs
    }

    purchase_seed = [
        ("pur-1", 55, "raw-ragi", 80, "KG", 4400, "14"),
        ("pur-2", 26, "raw-ragi", 100, "KG", 5800, "14"),
        ("pur-3", 11, "raw-ragi", 120, "KG", 7200, "14"),
        ("pur-4", 2, "raw-ragi", 100, "KG", 6200, "14"),
        ("pur-5", 45, "raw-bajra", 60, "KG", 2880, "14"),
        ("pur-6", 20, "raw-bajra", 75, "KG", 3750, "14"),
        ("pur-7", 24, "raw-foxtail", 50, "KG", 4750, "28"),
        ("pur-8", 5, "raw-foxtail", 65, "KG", 6370, "28"),
        ("pur-9", 28, "raw-turmeric", 25, "KG", 4500, "7"),
        ("pur-10", 12, "raw-turmeric", 30, "KG", 5700, "7"),
        ("pur-11", 21, "raw-pepper", 10, "KG", 6800, "28"),
        ("pur-12", 4, "raw-pepper", 12, "KG", 8520, "28"),
        ("pur-13", 35, "raw-cardamom", 4, "KG", 7200, "28"),
        ("pur-14", 18, "raw-jaggery", 45, "KG", 3600, "14"),
        ("pur-15", 6, "raw-jaggery", 50, "KG", 4150, "14"),
    ]

    for pid, days_ago, raw_id, qty, unit, overall_price, interval in purchase_seed:
        dt = date_days_ago(days_ago)
        qty_kg = to_kg(qty, unit)
        raw_obj = raw_map[raw_id]
        PurchaseRecord.objects.create(
            id=pid,
            date=dt,
            product=raw_obj,
            product_name_snapshot=raw_obj.name,
            quantity=qty,
            unit=unit,
            quantity_kg=qty_kg,
            overall_price=overall_price,
            price_per_kg=overall_price / qty_kg if qty_kg > 0 else 0,
            next_purchase_after=interval,
            created_at=timezone.make_aware(datetime.combine(dt, datetime.min.time()))
            + timedelta(hours=9),
        )

    recompute_purchase_rate_hikes()

    recipes = [
        (
            "mfg-ragi-mix",
            "Roasted Ragi Health Mix",
            [
                ("mat-1", "raw-ragi", 10, "KG", True, 25, 180, True, 8),
                ("mat-2", "raw-jaggery", 3, "KG", False, 0, 40, False, 0),
                ("mat-3", "raw-cardamom", 250, "Gram", False, 0, 20, False, 0),
            ],
        ),
        (
            "mfg-turmeric-blend",
            "Golden Turmeric Latte Blend",
            [
                ("mat-4", "raw-turmeric", 5, "KG", False, 0, 150, True, 12),
                ("mat-5", "raw-pepper", 500, "Gram", True, 30, 35, False, 0),
                ("mat-6", "raw-cardamom", 300, "Gram", False, 0, 25, False, 0),
            ],
        ),
        (
            "mfg-khichdi-mix",
            "Multi-Millet Khichdi Mix",
            [
                ("mat-7", "raw-foxtail", 8, "KG", True, 20, 90, False, 0),
                ("mat-8", "raw-bajra", 6, "KG", True, 20, 70, False, 0),
                ("mat-9", "raw-pepper", 200, "Gram", False, 0, 15, False, 0),
            ],
        ),
        (
            "mfg-bajra-porridge",
            "Organic Bajra Porridge Flour",
            [
                ("mat-10", "raw-bajra", 12, "KG", True, 18, 160, True, 5),
                ("mat-11", "raw-jaggery", 2, "KG", False, 0, 30, False, 0),
            ],
        ),
        (
            "mfg-foxtail-flakes",
            "Sun-Dried Foxtail Millet Flour",
            [
                ("mat-12", "raw-foxtail", 10, "KG", False, 0, 140, True, 7),
            ],
        ),
    ]

    mfg_map: dict[str, ManufacturedProduct] = {}
    for mfg_id, mfg_name, mat_list in recipes:
        prod = ManufacturedProduct.objects.create(id=mfg_id, name=mfg_name)
        for (
            line_id,
            raw_id,
            qty_used,
            unit,
            roasted,
            roast_price,
            milling,
            dried,
            wastage,
        ) in mat_list:
            raw_obj = raw_map[raw_id]
            RawMaterialLine.objects.create(
                id=line_id,
                manufactured_product=prod,
                raw_product=raw_obj,
                raw_product_name_snapshot=raw_obj.name,
                quantity_used=qty_used,
                unit=unit,
                roasted=roasted,
                roasted_price_per_kg=roast_price,
                milling_cost=milling,
                dried=dried,
                wastage_percent=wastage,
            )
        mfg_map[mfg_id] = recalculate_manufactured_product(prod)

    batch_seed = [
        ("batch-1", 110, "mfg-ragi-mix", 13.25, 12.2, 240, 14, 0.94),
        ("batch-2", 45, "mfg-ragi-mix", 13.25, 12.4, 245, 14, 0.97),
        ("batch-3", 18, "mfg-ragi-mix", 13.25, 12.45, 250, 14, 0.99),
        ("batch-4", 3, "mfg-ragi-mix", 13.25, 12.45, 260, 14, 1.0),
        ("batch-5", 50, "mfg-turmeric-blend", 5.8, 5.1, 490, 10, 0.95),
        ("batch-6", 19, "mfg-turmeric-blend", 5.8, 5.2, 520, 10, 1.0),
        ("batch-7", 36, "mfg-khichdi-mix", 14.2, 14.0, 210, 14, 0.96),
        ("batch-8", 9, "mfg-khichdi-mix", 14.2, 14.2, 220, 14, 1.0),
        ("batch-9", 72, "mfg-bajra-porridge", 14.0, 13.2, 175, 15, 0.95),
        ("batch-10", 25, "mfg-bajra-porridge", 14.0, 13.4, 185, 15, 1.0),
        ("batch-11", 40, "mfg-foxtail-flakes", 10.0, 9.2, 195, 20, 0.96),
        ("batch-12", 6, "mfg-foxtail-flakes", 10.0, 9.3, 205, 20, 1.0),
    ]

    prev_cost_by_prod: dict[str, float] = {}
    for (
        bid,
        days_ago,
        mfg_id,
        qty_used_kg,
        qty_mfg_kg,
        selling_per_kg,
        next_days,
        mult,
    ) in batch_seed:
        dt = date_days_ago(days_ago)
        prod = mfg_map[mfg_id]
        overall_cost = round(prod.overall_cost_price * mult, 2)
        cost_per_kg = overall_cost / qty_mfg_kg if qty_mfg_kg > 0 else 0.0
        prev_cost = prev_cost_by_prod.get(mfg_id)
        rate_hike = overall_cost - prev_cost if prev_cost is not None else None
        prev_cost_by_prod[mfg_id] = overall_cost
        profit_pct = (
            ((selling_per_kg - cost_per_kg) / selling_per_kg) * 100.0
            if selling_per_kg > 0
            else 0.0
        )

        ManufacturingRecord.objects.create(
            id=bid,
            date=dt,
            manufactured_product=prod,
            manufactured_product_name_snapshot=prod.name,
            quantity_used=qty_used_kg,
            quantity_used_unit="KG",
            quantity_used_kg=qty_used_kg,
            quantity_manufactured=qty_mfg_kg,
            quantity_manufactured_unit="KG",
            quantity_manufactured_kg=qty_mfg_kg,
            selling_price_per_kg=selling_per_kg,
            next_manufacture_after_days=next_days,
            overall_cost_price=overall_cost,
            overall_cost_per_kg=cost_per_kg,
            rate_hike_from_previous_overall_cost=rate_hike,
            profit_percentage=profit_pct,
            created_at=timezone.make_aware(datetime.combine(dt, datetime.min.time()))
            + timedelta(hours=11),
        )

    expense_seed = [
        ("e-1", 120, "exp-power", 4100),
        ("e-2", 95, "exp-pack", 3600),
        ("e-3", 75, "exp-transport", 2800),
        ("e-4", 50, "exp-maint", 5200),
        ("e-5", 38, "exp-labor", 6400),
        ("e-6", 27, "exp-pack", 4250),
        ("e-7", 23, "exp-power", 4600),
        ("e-8", 19, "exp-transport", 3100),
        ("e-9", 14, "exp-labor", 6800),
        ("e-10", 11, "exp-maint", 1950),
        ("e-11", 8, "exp-pack", 3900),
        ("e-12", 5, "exp-transport", 2750),
        ("e-13", 3, "exp-power", 4850),
        ("e-14", 1, "exp-labor", 7100),
    ]
    for eid, days_ago, exp_type_id, spend in expense_seed:
        dt = date_days_ago(days_ago)
        exp_type = exp_map[exp_type_id]
        ExpenseRecord.objects.create(
            id=eid,
            date=dt,
            expense_type=exp_type,
            expense_type_name_snapshot=exp_type.name,
            spend=spend,
            created_at=timezone.make_aware(datetime.combine(dt, datetime.min.time()))
            + timedelta(hours=15),
        )
