from django.urls import path
from rest_framework.routers import DefaultRouter
from .views import TripViewSet, DriverTripView, start_trip, arrive_trip, finish_trip
from rest_framework.authtoken.views import obtain_auth_token
from .views import TripViewSet, DriverTripView, start_trip, arrive_trip, finish_trip, logout_view

router = DefaultRouter()
router.register('trips', TripViewSet)

urlpatterns = router.urls + [
    path('driver/<str:code>/',DriverTripView.as_view()),
    path('driver/<str:code>/start/',start_trip),
    path('driver/<str:code>/arrive/', arrive_trip),
    path('driver/<str:code>/finish/', finish_trip),
    path('login/', obtain_auth_token),
    path('logout/', logout_view),
]
