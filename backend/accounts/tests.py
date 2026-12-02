from django.core.cache import cache
from rest_framework.test import APITestCase

from .models import User


class RegisterTests(APITestCase):
    url = "/api/auth/register/"

    def setUp(self):
        cache.clear()  # throttle counters (added in Part B) live in the cache

    def register(self, **overrides):
        data = {"username": "newfriend", "display_name": "New", "password": "Maple-River-7421"}
        data.update(overrides)
        return self.client.post(self.url, data, format="json")

    def test_registration_is_open_and_hashes_with_argon2(self):
        response = self.register()
        self.assertEqual(response.status_code, 201)
        self.assertTrue(User.objects.get(username="newfriend").password.startswith("argon2"))
        self.assertNotIn("password", response.data)

    def test_weak_passwords_are_rejected(self):
        for bad in ["password", "12345678", "newfriend1"]:
            response = self.register(password=bad)
            self.assertEqual(response.status_code, 400, bad)
            self.assertIn("password", response.data)

    def test_duplicate_username_is_rejected(self):
        self.register()
        self.assertEqual(self.register().status_code, 400)

class ThrottleTests(APITestCase):
    def setUp(self):
        cache.clear()

    def test_login_is_rate_limited(self):
        for _ in range(10):
            response = self.client.post(
                "/api/auth/login/", {"username": "x", "password": "y"}, format="json"
            )
            self.assertEqual(response.status_code, 401)
        blocked = self.client.post(
            "/api/auth/login/", {"username": "x", "password": "y"}, format="json"
        )
        self.assertEqual(blocked.status_code, 429)
        self.assertIn("Retry-After", blocked)

    def test_registration_is_rate_limited(self):
        for i in range(5):
            response = self.client.post(
                "/api/auth/register/",
                {"username": f"user{i}", "display_name": "U", "password": "Maple-River-7421"},
                format="json",
            )
            self.assertEqual(response.status_code, 201)
        blocked = self.client.post(
            "/api/auth/register/",
            {"username": "user99", "display_name": "U", "password": "Maple-River-7421"},
            format="json",
        )
        self.assertEqual(blocked.status_code, 429)

class AccountTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user(
            username="alex", password="Maple-River-7421", display_name="Alex"
        )
        self.client.force_authenticate(self.user)

    def test_can_edit_name_but_not_role(self):
        response = self.client.patch(
            "/api/auth/me/", {"display_name": "Al", "role": "admin"}, format="json"
        )
        self.assertEqual((response.status_code, response.data["display_name"]), (200, "Al"))
        self.user.refresh_from_db()
        self.assertEqual(self.user.role, "member")

    def test_username_must_stay_unique(self):
        User.objects.create_user(username="sam", password="testpass123")
        response = self.client.patch("/api/auth/me/", {"username": "sam"}, format="json")
        self.assertEqual(response.status_code, 400)

    def test_change_password_needs_correct_current_password(self):
        url = "/api/auth/change-password/"
        bad = self.client.post(
            url, {"current_password": "wrong", "new_password": "Cedar-Lake-5530"}, format="json"
        )
        self.assertEqual(bad.status_code, 400)
        good = self.client.post(
            url, {"current_password": "Maple-River-7421", "new_password": "Cedar-Lake-5530"},
            format="json",
        )
        self.assertEqual(good.status_code, 204)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("Cedar-Lake-5530"))

    def test_new_password_must_pass_validators(self):
        response = self.client.post(
            "/api/auth/change-password/",
            {"current_password": "Maple-River-7421", "new_password": "password"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("new_password", response.data)