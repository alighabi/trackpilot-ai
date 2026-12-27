from rest_framework import serializers
from .models import Trip, Driver


class TripSerializer(serializers.ModelSerializer):
    duration=serializers.DurationField(read_only=True)
    driver_name = serializers.SerializerMethodField()

    def get_driver_name(self, trip):
        if trip.driver:
            return str(trip.driver)
        return ''

    def validate_driver(self, driver):
        user = self.context['request'].user
        if driver and driver.owner != user:
            raise serializers.ValidationError('Invalid driver.')
        return driver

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
        
        