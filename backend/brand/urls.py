from django.urls import path

from brand.views import BrandContentView, CollectionListView, ContactInquiryCreateView


urlpatterns = [
    path("brand/", BrandContentView.as_view(), name="brand-content"),
    path("collections/", CollectionListView.as_view(), name="collection-list"),
    path("inquiries/", ContactInquiryCreateView.as_view(), name="contact-inquiry"),
]
