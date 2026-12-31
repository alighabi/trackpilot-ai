import secrets
from django.db import models
from django.conf import settings
from datetime import timedelta
from django.utils import timezone
import unicodedata

# Create your models here.
class Trip(models.Model):
    code=models.CharField(max_length=8, unique=True,blank=True)
    origin=models.CharField(max_length=100)
    destination=models.CharField(max_length=100)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='trips',
        null=True,
        blank=True,
    )
    STATUS_CHOICES= [
        ('assigned','Assigned'),
        ('started', 'Started'),
        ('arrived', 'Arrived'),
        ('finished', 'Finished'),
    ]
    status=models.CharField(max_length=20, choices=STATUS_CHOICES, default="assigned")
    started_at=models.DateTimeField(null=True,blank=True)
    arrived_at=models.DateTimeField(null=True,blank=True)
    finished_at=models.DateTimeField(null=True,blank=True)


    def __str__(self):
        return f"{self.code}: {self.origin} ->{self.destination}"
    @property
    def duration(self):
        if self.started_at and self.finished_at:
            return self.finished_at-self.started_at
        return None 
    def save(self, *args, **kwargs):
        if not self.code:
            chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
            while True:
                new_code = ''.join(secrets.choice(chars) for _ in range(8))
                if not Trip.objects.filter(code=new_code).exists():
                    self.code = new_code
                    break
        super().save(*args, **kwargs)
    def code_expired(self):
        if self.finished_at is None:
            return False
        return timezone.now() - self.finished_at > timedelta(hours=24)

    driver = models.ForeignKey(
        'Driver',
        on_delete=models.SET_NULL,
        related_name='trips',
        null=True,
        blank=True,
    )
    planned_start = models.DateTimeField(null=True, blank=True)
    start_lat = models.FloatField(null=True, blank=True)
    start_lng = models.FloatField(null=True, blank=True)
    vehicle = models.ForeignKey('Vehicle', on_delete=models.SET_NULL, related_name='trips', null=True, blank=True)
    trailer = models.ForeignKey('Vehicle', on_delete=models.SET_NULL, related_name='trailer_trips', null=True, blank=True)
    note = models.CharField(max_length=300, blank=True)
class CompanyProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='company_profile',
    )
    name = models.CharField(max_length=100)
    logo_text = models.CharField(max_length=4, blank=True)
    depot_name = models.CharField(max_length=100, blank=True)
    depot_address = models.CharField(max_length=200, blank=True)
    depot_phone = models.CharField(max_length=30, blank=True)

    def __str__(self):
        return self.name


def driver_code_prefix(first_name, last_name):
    text = unicodedata.normalize('NFKD', f'{first_name} {last_name}')
    text = text.encode('ascii', 'ignore').decode().upper()
    words = [''.join(c for c in w if c.isalpha()) for w in text.split()]
    words = [w for w in words if w]
    prefix = ''.join(w[0] for w in words)
    if words:
        prefix += words[0][1:]
    return (prefix + 'XXX')[:3]


class Driver(models.Model):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='drivers',
    )
    first_name = models.CharField(max_length=50)
    last_name = models.CharField(max_length=50)
    code = models.CharField(max_length=10, unique=True, blank=True)
    active = models.BooleanField(default=True)

    def __str__(self):
        return f'{self.first_name} {self.last_name}'

    def save(self, *args, **kwargs):
        if not self.code:
            chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
            prefix = driver_code_prefix(self.first_name, self.last_name)
            while True:
                suffix = ''.join(secrets.choice(chars) for _ in range(7))
                new_code = prefix + suffix
                if not Driver.objects.filter(code=new_code).exists():
                    self.code = new_code
                    break
        super().save(*args, **kwargs)

class DriverMessage(models.Model):
    driver = models.ForeignKey(
        Driver,
        on_delete=models.CASCADE,
        related_name='messages',
    )
    text = models.CharField(max_length=300, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    read = models.BooleanField(default=False)
    sender = models.CharField(max_length=10, default='company')
    audio = models.BinaryField(null=True, blank=True)
    audio_type = models.CharField(max_length=50, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.driver}: {self.text[:30]}'



class Vehicle(models.Model):
    KIND_CHOICES = [
        ('tractor', 'Tractor'),
        ('trailer', 'Trailer'),
        ('truck', 'Truck'),
        ('van', 'Van'),
    ]
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='vehicles',
    )
    plate = models.CharField(max_length=15)
    kind = models.CharField(
        max_length=10, choices=KIND_CHOICES, default='truck'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['plate']
        unique_together = ['owner', 'plate']

    def __str__(self):
        return self.plate



class FuelStop(models.Model):
    vehicle = models.ForeignKey(
        'Vehicle', on_delete=models.CASCADE, related_name='fuel_stops'
    )
    driver = models.ForeignKey(
        'Driver',
        on_delete=models.SET_NULL,
        related_name='fuel_stops',
        null=True,
        blank=True,
   
    )
    litres = models.DecimalField(max_digits=7, decimal_places=2)
    amount = models.DecimalField(
        max_digits=8, decimal_places=2, null=True, blank=True
    )
    odometer_km = models.PositiveIntegerField(null=True, blank=True)
    card = models.CharField(max_length=40, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']


class Stop(models.Model):
    trip = models.ForeignKey(Trip, on_delete=models.CASCADE, related_name='stops')
    position = models.PositiveIntegerField(default=1)
    name = models.CharField(max_length=100)
    address = models.CharField(max_length=200)
    phone = models.CharField(max_length=30, blank=True)
    arrived_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['position']

    def __str__(self):
        return f'{self.trip.code} #{self.position}: {self.name}'

        