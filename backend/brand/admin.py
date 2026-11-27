from django.contrib import admin

from brand.models import BrandContent, CollectionEntry, ContactInquiry


admin.site.site_header = "MANZOOR brand administration"
admin.site.site_title = "MANZOOR Admin"
admin.site.index_title = "Brand content and enquiries"


@admin.register(BrandContent)
class BrandContentAdmin(admin.ModelAdmin):
    list_display = ("key", "updated_at")
    fieldsets = (
        ("Announcement", {"fields": ("key", "announcement")}),
        ("Hero", {"fields": ("hero_eyebrow", "hero_title", "hero_accent", "hero_description", "hero_image", "hero_image_alt")}),
        ("Collection", {"fields": ("collection_eyebrow", "collection_heading", "collection_description")}),
        ("Brand story", {"fields": ("story_eyebrow", "story_heading", "story_body")}),
        ("Contact details", {"fields": ("contact_heading", "contact_description", "contact_email", "contact_phone")}),
    )


@admin.register(CollectionEntry)
class CollectionEntryAdmin(admin.ModelAdmin):
    list_display = ("sort_order", "number", "name", "slug", "is_published")
    list_display_links = ("name",)
    list_editable = ("sort_order", "is_published")
    list_filter = ("is_published",)
    search_fields = ("name", "note", "slug")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(ContactInquiry)
class ContactInquiryAdmin(admin.ModelAdmin):
    list_display = ("created_at", "name", "email", "subject", "status")
    list_editable = ("status",)
    list_filter = ("status", "created_at")
    search_fields = ("name", "email", "phone", "subject", "message")
    readonly_fields = ("name", "email", "phone", "subject", "message", "created_at")
