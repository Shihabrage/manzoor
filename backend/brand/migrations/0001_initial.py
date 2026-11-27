from django.core.validators import EmailValidator, MinValueValidator
from django.db import migrations, models

import brand.models


def seed_initial_content(apps, schema_editor):
    BrandContent = apps.get_model("brand", "BrandContent")
    CollectionEntry = apps.get_model("brand", "CollectionEntry")
    BrandContent.objects.get_or_create(key="home")
    CollectionEntry.objects.bulk_create(
        [
            CollectionEntry(
                slug="the-carry-collection",
                number="01",
                name="The carry collection",
                note="Handbags · Everyday silhouettes",
                image="/images/product-leather-crossbody.svg",
                image_alt="Illustrated structured handbag in a warm leather tone",
                sort_order=1,
            ),
            CollectionEntry(
                slug="objects-of-adornment",
                number="02",
                name="Objects of adornment",
                note="Jewelry · A considered finishing touch",
                image="/images/product-jewelry.svg",
                image_alt="Illustrated pearl and gold necklace",
                sort_order=2,
            ),
            CollectionEntry(
                slug="the-finer-details",
                number="03",
                name="The finer details",
                note="Accessories · Made to be kept",
                image="/images/product-textile.svg",
                image_alt="Illustrated patterned textile in deep wine and antique gold",
                sort_order=3,
            ),
        ],
        ignore_conflicts=True,
    )


class Migration(migrations.Migration):
    initial = True

    dependencies = []

    operations = [
        migrations.CreateModel(
            name="BrandContent",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("key", models.SlugField(default="home", max_length=32, unique=True)),
                ("announcement", models.CharField(default="Thoughtfully selected in Bangladesh", max_length=180)),
                ("hero_eyebrow", models.CharField(default="The MANZOOR collection · Dhaka", max_length=120)),
                ("hero_title", models.CharField(default="The art of carrying", max_length=180)),
                ("hero_accent", models.CharField(default="beautifully.", max_length=100)),
                ("hero_description", models.TextField(default="A considered collection of women’s accessories, shaped by quiet confidence, enduring design and the artistry of Bangladesh.", max_length=700)),
                ("hero_image", models.CharField(default="/images/product-leather-crossbody.svg", max_length=500, validators=[brand.models.validate_image_reference])),
                ("hero_image_alt", models.CharField(default="Illustration of a sculptural leather handbag", max_length=180)),
                ("collection_eyebrow", models.CharField(default="An expression of considered style", max_length=120)),
                ("collection_heading", models.CharField(default="The collection", max_length=120)),
                ("collection_description", models.CharField(default="Three facets of personal style. United by a love of form, material and detail.", max_length=300)),
                ("story_eyebrow", models.CharField(default="Our point of view", max_length=120)),
                ("story_heading", models.CharField(default="Beautifully made. Unmistakably yours.", max_length=180)),
                ("story_body", models.TextField(default="MANZOOR is a study in considered design: expressive forms, tactile materials and the small details that make a piece feel personal. Rooted in Bangladesh and open to the world, our point of view is simple—choose with care, and keep what you love.", max_length=1200)),
                ("contact_heading", models.CharField(default="The finest details speak softly.", max_length=120)),
                ("contact_description", models.CharField(default="For press, partnerships or a note to our team, we’d be delighted to hear from you.", max_length=300)),
                ("contact_email", models.EmailField(blank=True, max_length=254)),
                ("contact_phone", models.CharField(blank=True, max_length=32)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={"verbose_name": "brand content", "verbose_name_plural": "brand content", "ordering": ("key",)},
        ),
        migrations.CreateModel(
            name="CollectionEntry",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("slug", models.SlugField(max_length=80, unique=True)),
                ("number", models.CharField(max_length=4)),
                ("name", models.CharField(max_length=120)),
                ("note", models.CharField(max_length=180)),
                ("image", models.CharField(max_length=500, validators=[brand.models.validate_image_reference])),
                ("image_alt", models.CharField(max_length=180)),
                ("sort_order", models.PositiveSmallIntegerField(default=0, validators=[MinValueValidator(0)])),
                ("is_published", models.BooleanField(default=True)),
            ],
            options={"verbose_name": "collection entry", "verbose_name_plural": "collection entries", "ordering": ("sort_order", "id")},
        ),
        migrations.CreateModel(
            name="ContactInquiry",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=100)),
                ("email", models.EmailField(max_length=254, validators=[EmailValidator()])),
                ("phone", models.CharField(blank=True, max_length=32)),
                ("subject", models.CharField(blank=True, max_length=120)),
                ("message", models.TextField(max_length=3000)),
                ("status", models.CharField(choices=[("new", "New"), ("in_progress", "In progress"), ("resolved", "Resolved")], db_index=True, default="new", max_length=16)),
                ("created_at", models.DateTimeField(auto_now_add=True, db_index=True)),
            ],
            options={"verbose_name": "contact inquiry", "verbose_name_plural": "contact inquiries", "ordering": ("-created_at",)},
        ),
        migrations.RunPython(seed_initial_content, migrations.RunPython.noop),
    ]
