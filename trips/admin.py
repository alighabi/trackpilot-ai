from django.contrib import admin
from .models import Trip, CompanyProfile, Driver

admin.site.register(Trip)
admin.site.register(CompanyProfile)


@admin.register(Driver)
class DriverAdmin(admin.ModelAdmin):
    list_display = ('first_name', 'last_name', 'code', 'owner', 'active')
    readonly_fields = ('code',)