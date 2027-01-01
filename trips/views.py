from django.http import Http404, HttpResponse
from datetime import timedelta
from django.db.models import Count, Q, Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, viewsets
from rest_framework.decorators import (
    api_view,
    authentication_classes,
    permission_classes,
    throttle_classes,
)
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle, ScopedRateThrottle
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView
from .models import Trip, Driver, DriverMessage, Vehicle, FuelStop, CompanyProfile, Stop
from .serializers import TripSerializer, DriverSerializer, VehicleSerializer, FuelStopSerializer


MAX_AUDIO_BYTES = 1024 * 1024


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

    def destroy(self, request, *args, **kwargs):
        trip = self.get_object()
        if trip.status != 'assigned':
            return Response({'error': 'Only assigned trips can be deleted.'}, status=400)
        return super().destroy(request, *args, **kwargs)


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
    try:
        lat = float(request.data.get('lat'))
        lng = float(request.data.get('lng'))
    except (TypeError, ValueError):
        return Response({'error': 'GPS position required'}, status=400)
    if not (-90 <= lat <= 90 and -180 <= lng <= 180):
        return Response({'error': 'GPS position required'}, status=400)
    trip.status = 'started'
    trip.started_at = timezone.now()
    trip.start_lat = lat
    trip.start_lng = lng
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
@permission_classes([AllowAny])
@throttle_classes([AnonRateThrottle])
def arrive_stop(request, code):
    trip = get_driver_trip(code)
    if trip.status != 'started':
        return Response({'error': 'Trip not started'}, status=400)
    stop = trip.stops.filter(arrived_at__isnull=True).first()
    if stop is None:
        return Response({'error': 'No stops left'}, status=400)
    stop.arrived_at = timezone.now()
    stop.save()
    return Response(TripSerializer(trip).data)


@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
def logout_view(request):
    refresh = request.data.get('refresh')
    if not refresh:
        return Response({'error': 'Refresh token required'}, status=400)
    try:
        RefreshToken(refresh).blacklist()
    except TokenError:
        return Response({'error': 'Invalid token'}, status=400)
    return Response(status=204)


class LoginView(TokenObtainPairView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'login'

    
@api_view(['GET', 'PATCH'])
def me_view(request):
    profile = getattr(request.user, 'company_profile', None)
    if request.method == 'PATCH' and not profile:
        profile = CompanyProfile.objects.create(
            user=request.user, name=request.user.username
        )
    if request.method == 'PATCH' and profile:
        limits = {'depot_name': 100, 'depot_address': 200, 'depot_phone': 30}
        for field, limit in limits.items():
            if field in request.data:
                setattr(profile, field, str(request.data[field]).strip()[:limit])
        profile.save()
    return Response(
        {
            'username': request.user.username,
            'company_name': profile.name if profile else '',
            'logo_text': profile.logo_text if profile else '',
            'depot_name': profile.depot_name if profile else '',
            'depot_address': profile.depot_address if profile else '',
            'depot_phone': profile.depot_phone if profile else '',
        }
    )
   

class DriverViewSet(viewsets.ModelViewSet):
    serializer_class = DriverSerializer
    http_method_names = ['get', 'post', 'patch', 'head', 'options']

    def get_queryset(self):
        return Driver.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=True, methods=['post'])
    def message(self, request, pk=None):
        driver = self.get_object()
        text = str(request.data.get('text', '')).strip()
        audio = request.FILES.get('audio')
        if len(text) > 300 or (not text and audio is None):
            return Response({'error': 'Invalid message'}, status=400)
        audio_bytes = None
        audio_type = ''
        if audio is not None:
            if audio.size > MAX_AUDIO_BYTES or not audio.content_type.startswith('audio/'):
                return Response({'error': 'Invalid audio'}, status=400)
            audio_bytes = audio.read()
            audio_type = audio.content_type
        DriverMessage.objects.create(
            driver=driver,
            text=text,
            audio=audio_bytes,
            audio_type=audio_type,
        )
        return Response({'ok': True}, status=201)
        
@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([AnonRateThrottle])
def driver_profile(request):
    code = str(request.data.get('code', ''))
    code = code.replace('-', '').replace(' ', '').upper()
    driver = Driver.objects.filter(code=code, active=True).first()
    if driver is None:
        return Response({'error': 'Driver not found'}, status=404)

    start = timezone.localtime().replace(
        hour=0, minute=0, second=0, microsecond=0
    )
    end = start + timedelta(days=7)
    trips = driver.trips.filter(
        Q(planned_start__isnull=True) | Q(planned_start__lt=end)
    ).exclude(status='finished', planned_start__lt=start)
    trips = [trip for trip in trips if not trip.code_expired()]
    trips.sort(
        key=lambda trip: (trip.planned_start is None, trip.planned_start or start)
    )
    company = getattr(driver.owner, 'company_profile', None)
    messages = [
        {
            'id': m.id,
            'text': m.text,
            'created_at': m.created_at,
            'read': m.read,
            'sender': m.sender,
            'has_audio': bool(m.audio_type),
        }
        for m in driver.messages.defer('audio')[:20]
    ]
    unread = driver.messages.filter(read=False, sender='company').count()
    return Response(
        {
            'name': str(driver),
            'code': driver.code,
            'company_name': company.name if company else '',
            'logo_text': company.logo_text if company else '',
            'depot_name': company.depot_name if company else '',
            'depot_address': company.depot_address if company else '',
            'depot_phone': company.depot_phone if company else '',
            'messages': messages,
            'unread': unread,
            'trips': TripSerializer(trips, many=True).data,
        }
    )


@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([AnonRateThrottle])
def driver_messages_read(request):
    code = str(request.data.get('code', ''))
    code = code.replace('-', '').replace(' ', '').upper()
    driver = Driver.objects.filter(code=code, active=True).first()
    if driver is None:
        return Response({'error': 'Driver not found'}, status=404)
    driver.messages.filter(read=False, sender='company').update(read=True)
    return Response({'ok': True})
def audio_response(message):
    if message is None or not message.audio_type:
        raise Http404
    return HttpResponse(bytes(message.audio), content_type=message.audio_type)


@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([AnonRateThrottle])
def driver_message_audio(request, message_id):
    code = str(request.data.get('code', ''))
    code = code.replace('-', '').replace(' ', '').upper()
    driver = Driver.objects.filter(code=code, active=True).first()
    if driver is None:
        return Response({'error': 'Driver not found'}, status=404)
    message = driver.messages.filter(id=message_id).first()
    return audio_response(message)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def company_message_audio(request, message_id):
    message = DriverMessage.objects.filter(
        id=message_id, driver__owner=request.user
    ).first()
    return audio_response(message)


@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([AnonRateThrottle])
def driver_message_send(request):
    code = str(request.data.get('code', ''))
    code = code.replace('-', '').replace(' ', '').upper()
    driver = Driver.objects.filter(code=code, active=True).first()
    if driver is None:
        return Response({'error': 'Driver not found'}, status=404)
    text = str(request.data.get('text', '')).strip()
    audio = request.FILES.get('audio')
    if len(text) > 300 or (not text and audio is None):
        return Response({'error': 'Invalid message'}, status=400)
    audio_bytes = None
    audio_type = ''
    if audio is not None:
        if audio.size > MAX_AUDIO_BYTES or not audio.content_type.startswith('audio/'):
            return Response({'error': 'Invalid audio'}, status=400)
        audio_bytes = audio.read()
        audio_type = audio.content_type
    driver.messages.create(
        sender='driver',
        text=text,
        audio=audio_bytes,
        audio_type=audio_type,
    )
    return Response({'ok': True}, status=201)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def company_conversation(request, driver_id):
    driver = get_object_or_404(Driver, id=driver_id, owner=request.user)
    messages = [
        {
            'id': m.id,
            'text': m.text,
            'created_at': m.created_at,
            'read': m.read,
            'sender': m.sender,
            'has_audio': bool(m.audio_type),
        }
        for m in driver.messages.defer('audio')[:50]
    ]
    return Response(messages)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def company_replies_read(request, driver_id):
    driver = get_object_or_404(Driver, id=driver_id, owner=request.user)
    driver.messages.filter(sender='driver', read=False).update(read=True)
    return Response({'ok': True})


class VehicleViewSet(viewsets.ModelViewSet):
    serializer_class = VehicleSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Vehicle.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)



class FuelStopViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = FuelStopSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        stops = FuelStop.objects.filter(vehicle__owner=self.request.user)
        vehicle = self.request.query_params.get('vehicle', '')
        if vehicle.isdigit():
            stops = stops.filter(vehicle_id=vehicle)
        return stops



@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([AnonRateThrottle])
def driver_fuel(request):
    code = str(request.data.get('code', ''))
    code = code.replace('-', '').replace(' ', '').upper()
    driver = Driver.objects.filter(code=code, active=True).first()
    if driver is None:
        return Response({'error': 'Driver not found'}, status=404)
    serializer = FuelStopSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    vehicle = serializer.validated_data['vehicle']
    if not driver.trips.filter(vehicle=vehicle).exists():
        return Response({'error': 'Invalid vehicle'}, status=400)
    serializer.save(driver=driver)
    return Response(serializer.data, status=201)


@api_view(['GET'])
def stop_book(request):
    stops = Stop.objects.filter(trip__owner=request.user).order_by('-id')
    seen = set()
    result = []
    for stop in stops:
        key = stop.name.strip().lower()
        if key in seen:
            continue
        seen.add(key)
        result.append(
            {'name': stop.name, 'address': stop.address, 'phone': stop.phone}
        )
        if len(result) >= 100:
            break
    return Response(result)


@api_view(['GET'])
def fuel_summary(request):
    today = timezone.localdate()
    try:
        year, number = (int(part) for part in request.query_params.get('month', '').split('-'))
        start = today.replace(year=year, month=number, day=1)
    except ValueError:
        start = today.replace(day=1)
    if start.month == 12:
        end = start.replace(year=start.year + 1, month=1)
    else:
        end = start.replace(month=start.month + 1)
    stops = FuelStop.objects.filter(
        vehicle__owner=request.user,
        created_at__date__gte=start,
        created_at__date__lt=end,
    )
    total = stops.aggregate(
        total_litres=Sum('litres'), total_amount=Sum('amount'), fills=Count('id')
    )
    rows = (
        stops.values('vehicle__plate')
        .annotate(
            total_litres=Sum('litres'), total_amount=Sum('amount'), fills=Count('id')
        )
        .order_by('vehicle__plate')
    )
    return Response(
        {
            'month': start.strftime('%Y-%m'),
            'litres': float(total['total_litres'] or 0),
            'amount': float(total['total_amount'] or 0),
            'fills': total['fills'],
            'vehicles': [
                {
                    'plate': row['vehicle__plate'],
                    'litres': float(row['total_litres']),
                    'amount': float(row['total_amount'] or 0),
                    'fills': row['fills'],
                }
                for row in rows
            ],
        }
    )
    
    
    


