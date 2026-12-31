from rest_framework import serializers
from .models import Trip, Driver, Vehicle, FuelStop, Stop


class StopSerializer(serializers.ModelSerializer):
    class Meta:
        model = Stop
        fields = ['id', 'position', 'name', 'address', 'phone', 'arrived_at']
        read_only_fields = ['position', 'arrived_at']

class TripSerializer(serializers.ModelSerializer):
    duration=serializers.DurationField(read_only=True)
    driver_name = serializers.SerializerMethodField()
    vehicle_plate = serializers.SerializerMethodField()
    trailer_plate = serializers.SerializerMethodField()
    vehicle_kind = serializers.CharField(source='vehicle.kind', read_only=True, default='')
    stops = StopSerializer(many=True, required=False)

    
    def create(self, validated_data):
        stops_data = validated_data.pop('stops', [])
        trip = super().create(validated_data)
        for index, stop in enumerate(stops_data, start=1):
            Stop.objects.create(trip=trip, position=index, **stop)
        return trip

    def update(self, trip, validated_data):
        validated_data.pop('stops', None)
        return super().update(trip, validated_data)

    def get_driver_name(self, trip):
        if trip.driver:
            return str(trip.driver)
        return ''

    def get_vehicle_plate(self, trip):
        if trip.vehicle:
            return trip.vehicle.plate
        return ''

    def get_trailer_plate(self, trip):
        return trip.trailer.plate if trip.trailer else ''

    def validate_driver(self, driver):
        user = self.context['request'].user
        if driver and driver.owner != user:
            raise serializers.ValidationError('Invalid driver.')
        return driver

    def validate_vehicle(self, vehicle):
        user = self.context['request'].user
        if vehicle and vehicle.owner != user:
            raise serializers.ValidationError('Invalid vehicle.')
        return vehicle

    def validate_trailer(self, trailer):
        return self.validate_vehicle(trailer)

    class Meta:
        model = Trip
        fields = '__all__'
        read_only_fields = [
            'owner',
            'code',
            'status',
            'started_at',
            'arrived_at',
            'finished_at',
        ]
class DriverSerializer(serializers.ModelSerializer):
    unread_replies = serializers.SerializerMethodField()

    def get_unread_replies(self, driver):
        return driver.messages.filter(sender='driver', read=False).count()

    class Meta:
        model = Driver
        fields = ['id', 'first_name', 'last_name', 'code', 'active', 'unread_replies']
        read_only_fields = ['code']

class VehicleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Vehicle
        fields = ['id', 'plate', 'kind']

    def validate_plate(self, value):
        plate = ''.join(value.split()).upper()
        if not plate:
            raise serializers.ValidationError('Plate required')
        request = self.context.get('request')
        if request:
            same = Vehicle.objects.filter(owner=request.user, plate=plate)
            if self.instance:
                same = same.exclude(pk=self.instance.pk)
            if same.exists():
                raise serializers.ValidationError('Plate already exists')
        return plate



class FuelStopSerializer(serializers.ModelSerializer):
    vehicle_plate = serializers.CharField(source='vehicle.plate', read_only=True)
    driver_name = serializers.SerializerMethodField()

    def get_driver_name(self, stop):
        return str(stop.driver) if stop.driver else ''

    def validate_litres(self, value):
        if value <= 0:
            raise serializers.ValidationError('Litres must be positive.')
        return value

    class Meta:
        model = FuelStop
        fields = [
            'id',
            'vehicle',
            'vehicle_plate',
            'driver_name',
            'litres',
            'amount',
            'odometer_km',
            'card',
            'created_at',
        ]
        read_only_fields = ['created_at']

        
        