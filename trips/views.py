from django.shortcuts import render
from rest_framework.authtoken.views import ObtainAuthToken
from rest_framework.throttling import AnonRateThrottle, ScopedRateThrottle
from rest_framework import viewsets, generics
from .models import Trip
from .serializers import TripSerializer
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from django.http import Http404

def get_driver_trip(code):
    trip = get_object_or_404(Trip, code=code)
    if trip.code_expired():
        raise Http404
    return trip

class TripViewSet(viewsets.ModelViewSet):
    queryset = Trip.objects.all()
    serializer_class = TripSerializer

    def get_queryset(self):
        return Trip.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class DriverTripView(generics.RetrieveAPIView):
    queryset = Trip.objects.all()
    serializer_class = TripSerializer
    lookup_field = 'code'
    permission_classes = [AllowAny]
    throttle_classes = [AnonRateThrottle]

    def get_object(self):
        return get_driver_trip(self.kwargs['code'])


@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([AnonRateThrottle])
def start_trip(request, code):
    trip = get_driver_trip(code)
    if trip.status != 'assigned':
        return Response({'error': 'Trip already started'}, status=400)
    trip.status = 'started'
    trip.started_at = timezone.now()
    trip.save()
    return Response(TripSerializer(trip).data)


@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([AnonRateThrottle])
def arrive_trip(request, code):
    trip = get_driver_trip(code)
    if trip.status != 'started':
        return Response({'error': 'Trip not started'}, status=400)
    trip.status = 'arrived'
    trip.arrived_at = timezone.now()
    trip.save()
    return Response(TripSerializer(trip).data)


@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([AnonRateThrottle])
def finish_trip(request, code):
    trip = get_driver_trip(code)
    if trip.status != 'arrived':
        return Response({'error': 'Trip not arrived'}, status=400)
    trip.status = 'finished'
    trip.finished_at = timezone.now()
    trip.save()
    return Response(TripSerializer(trip).data)

@api_view(['POST'])
def logout_view(request):
    request.user.auth_token.delete()
    return Response(status=204)

class LoginView(ObtainAuthToken):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'login'
    
