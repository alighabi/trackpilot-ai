import secrets
from django.db import models
from django.conf import settings
from datetime import timedelta
from django.utils import timezone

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

class CompanyProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='company_profile',
    )
    name = models.CharField(max_length=100)
    logo_text = models.CharField(max_length=4, blank=True)

    def __str__(self):
        return self.name