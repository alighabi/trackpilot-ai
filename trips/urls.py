from django.urls import path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    TripViewSet,
    DriverTripView,
    start_trip,
    arrive_trip,
    finish_trip,
    logout_view,
    LoginView,
    me_view,
)

router = DefaultRouter()
router.register('trips', TripViewSet)

urlpatterns = router.urls + [
    path('driver/<str:code>/', DriverTripView.as_view()),
    path('driver/<str:code>/start/', start_trip),
    path('driver/<str:code>/arrive/', arrive_trip),
    path('driver/<str:code>/finish/', finish_trip),
    path('login/', LoginView.as_view()),
    path('refresh/', TokenRefreshView.as_view()),
    path('logout/', logout_view),
    path('me/', me_view),
]


