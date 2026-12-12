from django.test import TestCase
from rest_framework.test import APIClient

from operations.models import ManufacturedProduct, PurchaseRecord, RawProduct


class AsmApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_auth_login_me_and_logout(self):
        # Unauthenticated bootstrap should be rejected
        res_unauth = self.client.get("/api/bootstrap/")
        self.assertEqual(res_unauth.status_code, 401)

        # Invalid password fails
        res_bad = self.client.post(
            "/api/auth/login/",
            {"username": "admin", "password": "wrong"},
            format="json",
        )
        self.assertEqual(res_bad.status_code, 401)

        # Valid login succeeds and returns token
        res_ok = self.client.post(
            "/api/auth/login/",
            {"username": "admin", "password": "adminStrong123!"},
            format="json",
        )
        self.assertEqual(res_ok.status_code, 200)
        token = res_ok.data["token"]
        self.assertEqual(res_ok.data["username"], "admin")

        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token}")
        res_me = self.client.get("/api/auth/me/")
        self.assertEqual(res_me.status_code, 200)
        self.assertEqual(res_me.data["username"], "admin")

        # Logout deletes token
        res_logout = self.client.post("/api/auth/logout/")
        self.assertEqual(res_logout.status_code, 200)

        res_after = self.client.get("/api/auth/me/")
        self.assertEqual(res_after.status_code, 401)

    def test_bootstrap_purchase_impact_and_manufacturing_batch(self):
        res_login = self.client.post(
            "/api/auth/login/",
            {"username": "admin", "password": "adminStrong123!"},
            format="json",
        )
        token = res_login.data["token"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token}")

        res_boot = self.client.get("/api/bootstrap/")
        self.assertEqual(res_boot.status_code, 200)
        self.assertGreaterEqual(len(res_boot.data["rawProducts"]), 5)
        self.assertGreaterEqual(len(res_boot.data["manufacturedProducts"]), 3)

        ragi = RawProduct.objects.get(id="raw-ragi")
        ragi_mix_before = ManufacturedProduct.objects.get(id="mfg-ragi-mix")
        old_cost_per_kg = ragi_mix_before.cost_per_kg

        # Record a higher-priced purchase of ragi
        res_purchase = self.client.post(
            "/api/purchases/",
            {
                "date": "2026-12-10",
                "productId": ragi.id,
                "quantity": 100,
                "unit": "KG",
                "overallPrice": 10000,
                "nextPurchaseAfter": "14",
            },
            format="json",
        )
        self.assertEqual(res_purchase.status_code, 201)
        self.assertAlmostEqual(res_purchase.data["savedPurchase"]["pricePerKg"], 100.0)
        self.assertTrue(len(res_purchase.data["impactedProducts"]) >= 1)

        ragi_mix_after = ManufacturedProduct.objects.get(id="mfg-ragi-mix")
        self.assertGreater(ragi_mix_after.cost_per_kg, old_cost_per_kg)
        self.assertGreater(PurchaseRecord.objects.count(), 10)

        # Record a manufacturing batch
        res_batch = self.client.post(
            "/api/manufacturing-records/",
            {
                "date": "2026-12-10",
                "manufacturedProductId": "mfg-ragi-mix",
                "quantityUsed": 13.25,
                "quantityUsedUnit": "KG",
                "quantityManufactured": 12.5,
                "quantityManufacturedUnit": "KG",
                "sellingPricePerKg": 300,
                "nextManufactureAfterDays": 14,
            },
            format="json",
        )
        self.assertEqual(res_batch.status_code, 201)
        self.assertAlmostEqual(
            res_batch.data["overallCostPrice"], ragi_mix_after.overall_cost_price, places=2
        )
        self.assertGreater(res_batch.data["profitPercentage"], 0)
