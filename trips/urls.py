from django.urls import path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    VehicleViewSet,
    FuelStopViewSet,
    driver_fuel,
    fuel_summary,
    TripViewSet,
    DriverViewSet,
    DriverTripView,
    start_trip,
    arrive_trip,
    arrive_stop,
    stop_book,
    finish_trip,
    logout_view,
    LoginView,
    me_view,
    driver_profile,
    driver_messages_read,
    driver_message_audio, company_message_audio, driver_message_send,
    company_conversation, company_replies_read,
)

router = DefaultRouter()
router.register('trips', TripViewSet)
router.register('drivers', DriverViewSet, basename='driver')
router.register('vehicles', VehicleViewSet, basename='vehicle')
router.register('fuel', FuelStopViewSet, basename='fuel')

urlpatterns = router.urls + [
    path('driver-profile/', driver_profile),
    path('driver-fuel/', driver_fuel),
    path('fuel-summary/', fuel_summary),
    path('driver-messages/read/', driver_messages_read),
    path('driver-messages/send/', driver_message_send),
    path('driver-messages/<int:message_id>/audio/', driver_message_audio),
    path('messages/<int:message_id>/audio/', company_message_audio),
    path('drivers/<int:driver_id>/conversation/', company_conversation),
    path('drivers/<int:driver_id>/replies-read/', company_replies_read),
    path('driver/<str:code>/', DriverTripView.as_view()),
    path('driver/<str:code>/start/', start_trip),
    path('driver/<str:code>/arrive/', arrive_trip),
    path('driver/<str:code>/stop-arrive/', arrive_stop),
    path('driver/<str:code>/finish/', finish_trip),
    path('login/', LoginView.as_view()),
    path('refresh/', TokenRefreshView.as_view()),
    path('logout/', logout_view),
    path('me/', me_view),
    path('stop-book/', stop_book),

]



