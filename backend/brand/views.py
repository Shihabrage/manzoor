from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from brand.models import BrandContent, CollectionEntry
from brand.serializers import (
    BrandContentSerializer,
    CollectionEntrySerializer,
    ContactInquirySerializer,
)


class BrandContentView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        content = get_object_or_404(BrandContent, key="home")
        return Response(BrandContentSerializer(content).data)


class CollectionListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = CollectionEntrySerializer
    queryset = CollectionEntry.objects.filter(is_published=True)


class ContactInquiryCreateView(generics.CreateAPIView):
    permission_classes = [AllowAny]
    serializer_class = ContactInquirySerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "contact_inquiry"

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if not serializer.validated_data.pop("website", ""):
            serializer.save()
        return Response(
            {"detail": "Thank you for reaching out. Our team will be in touch."},
            status=status.HTTP_201_CREATED,
        )
