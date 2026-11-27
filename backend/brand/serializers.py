from rest_framework import serializers

from brand.models import BrandContent, CollectionEntry, ContactInquiry


class BrandContentSerializer(serializers.ModelSerializer):
    class Meta:
        model = BrandContent
        exclude = ("id",)
        read_only_fields = ("key", "updated_at")


class CollectionEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = CollectionEntry
        fields = ("slug", "number", "name", "note", "image", "image_alt")


class ContactInquirySerializer(serializers.ModelSerializer):
    website = serializers.CharField(required=False, allow_blank=True, write_only=True, max_length=200)

    class Meta:
        model = ContactInquiry
        fields = ("name", "email", "phone", "subject", "message", "website")
        extra_kwargs = {
            "name": {"trim_whitespace": True},
            "email": {"trim_whitespace": True},
            "phone": {"required": False, "allow_blank": True, "trim_whitespace": True},
            "subject": {"required": False, "allow_blank": True, "trim_whitespace": True},
            "message": {"trim_whitespace": True},
        }

    def validate_name(self, value):
        if not value:
            raise serializers.ValidationError("Please enter your name.")
        return value

    def validate_message(self, value):
        if not value:
            raise serializers.ValidationError("Please enter a message.")
        return value
