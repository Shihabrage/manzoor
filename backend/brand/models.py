from django.core.exceptions import ValidationError
from django.core.validators import EmailValidator, MinValueValidator
from django.db import models


def validate_image_reference(value):
    if not value.startswith("/images/") and not value.startswith("https://"):
        raise ValidationError("Use a site image path (/images/...) or a secure HTTPS image URL.")
    if value.startswith("//"):
        raise ValidationError("Protocol-relative image URLs are not supported.")


class BrandContent(models.Model):
    key = models.SlugField(max_length=32, unique=True, default="home")
    announcement = models.CharField(max_length=180, default="Thoughtfully selected in Bangladesh")
    hero_eyebrow = models.CharField(max_length=120, default="The MANZOOR collection · Dhaka")
    hero_title = models.CharField(max_length=180, default="The art of carrying")
    hero_accent = models.CharField(max_length=100, default="beautifully.")
    hero_description = models.TextField(
        max_length=700,
        default="A considered collection of women’s accessories, shaped by quiet confidence, enduring design and the artistry of Bangladesh.",
    )
    hero_image = models.CharField(
        max_length=500,
        default="/images/product-leather-crossbody.svg",
        validators=[validate_image_reference],
    )
    hero_image_alt = models.CharField(max_length=180, default="Illustration of a sculptural leather handbag")
    collection_eyebrow = models.CharField(max_length=120, default="An expression of considered style")
    collection_heading = models.CharField(max_length=120, default="The collection")
    collection_description = models.CharField(
        max_length=300,
        default="Three facets of personal style. United by a love of form, material and detail.",
    )
    story_eyebrow = models.CharField(max_length=120, default="Our point of view")
    story_heading = models.CharField(max_length=180, default="Beautifully made. Unmistakably yours.")
    story_body = models.TextField(
        max_length=1200,
        default="MANZOOR is a study in considered design: expressive forms, tactile materials and the small details that make a piece feel personal. Rooted in Bangladesh and open to the world, our point of view is simple—choose with care, and keep what you love.",
    )
    contact_heading = models.CharField(max_length=120, default="The finest details speak softly.")
    contact_description = models.CharField(
        max_length=300,
        default="For press, partnerships or a note to our team, we’d be delighted to hear from you.",
    )
    contact_email = models.EmailField(max_length=254, blank=True)
    contact_phone = models.CharField(max_length=32, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "brand content"
        verbose_name_plural = "brand content"
        ordering = ("key",)

    def __str__(self):
        return f"Brand content: {self.key}"


class CollectionEntry(models.Model):
    slug = models.SlugField(max_length=80, unique=True)
    number = models.CharField(max_length=4)
    name = models.CharField(max_length=120)
    note = models.CharField(max_length=180)
    image = models.CharField(max_length=500, validators=[validate_image_reference])
    image_alt = models.CharField(max_length=180)
    sort_order = models.PositiveSmallIntegerField(default=0, validators=[MinValueValidator(0)])
    is_published = models.BooleanField(default=True)

    class Meta:
        ordering = ("sort_order", "id")
        verbose_name = "collection entry"
        verbose_name_plural = "collection entries"

    def __str__(self):
        return self.name


class ContactInquiry(models.Model):
    class Status(models.TextChoices):
        NEW = "new", "New"
        IN_PROGRESS = "in_progress", "In progress"
        RESOLVED = "resolved", "Resolved"

    name = models.CharField(max_length=100)
    email = models.EmailField(max_length=254, validators=[EmailValidator()])
    phone = models.CharField(max_length=32, blank=True)
    subject = models.CharField(max_length=120, blank=True)
    message = models.TextField(max_length=3000)
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.NEW, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ("-created_at",)
        verbose_name = "contact inquiry"
        verbose_name_plural = "contact inquiries"

    def __str__(self):
        return f"{self.name} · {self.created_at:%Y-%m-%d}"
