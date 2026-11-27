from django.core.exceptions import ValidationError
from django.test import TestCase
from rest_framework.test import APITestCase

from brand.models import BrandContent, CollectionEntry, ContactInquiry


class BrandApiTests(APITestCase):
    def test_brand_endpoint_returns_editable_content(self):
        response = self.client.get("/api/v1/brand/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["key"], "home")
        self.assertEqual(response.data["hero_title"], "The art of carrying")
        self.assertTrue(BrandContent.objects.filter(key="home").exists())

    def test_collection_endpoint_only_returns_published_entries_in_order(self):
        first = CollectionEntry.objects.create(
            slug="published-item",
            number="01",
            name="Published item",
            note="Handbags",
            image="/images/product-leather-crossbody.svg",
            image_alt="Handbag",
            sort_order=1,
        )
        CollectionEntry.objects.create(
            slug="unpublished-item",
            number="02",
            name="Unpublished item",
            note="Jewelry",
            image="/images/product-jewelry.svg",
            image_alt="Necklace",
            sort_order=2,
            is_published=False,
        )

        response = self.client.get("/api/v1/collections/")

        self.assertEqual(response.status_code, 200)
        slugs = [entry["slug"] for entry in response.data]
        self.assertIn(first.slug, slugs)
        self.assertNotIn("unpublished-item", slugs)
        self.assertEqual(
            slugs,
            [
                entry.slug
                for entry in CollectionEntry.objects.filter(is_published=True).order_by("sort_order", "id")
            ],
        )

    def test_contact_endpoint_saves_a_valid_inquiry(self):
        response = self.client.post(
            "/api/v1/inquiries/",
            {
                "name": "Ayesha",
                "email": "ayesha@example.com",
                "phone": "01712345678",
                "subject": "Collection enquiry",
                "message": "I would like to know more about the collection.",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(set(response.data), {"detail"})
        self.assertEqual(ContactInquiry.objects.get().email, "ayesha@example.com")

    def test_contact_honeypot_discards_automated_submission(self):
        response = self.client.post(
            "/api/v1/inquiries/",
            {
                "name": "Spam bot",
                "email": "bot@example.com",
                "message": "Automated message",
                "website": "filled-in-by-bot",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertFalse(ContactInquiry.objects.exists())

    def test_contact_endpoint_rejects_invalid_email(self):
        response = self.client.post(
            "/api/v1/inquiries/",
            {
                "name": "Ayesha",
                "email": "not-an-email",
                "message": "Please contact me.",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertFalse(ContactInquiry.objects.exists())

    def test_contact_endpoint_requires_a_message(self):
        response = self.client.post(
            "/api/v1/inquiries/",
            {"name": "Ayesha", "email": "ayesha@example.com", "message": ""},
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertFalse(ContactInquiry.objects.exists())


class CollectionImageValidationTests(TestCase):
    def test_collection_rejects_non_https_external_images(self):
        entry = CollectionEntry(
            slug="unsafe-image",
            number="01",
            name="Unsafe image",
            note="Accessories",
            image="javascript:alert(1)",
            image_alt="Image",
        )

        with self.assertRaisesMessage(ValidationError, "Use a site image path"):
            entry.full_clean()
