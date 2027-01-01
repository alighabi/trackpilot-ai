from django.test import TestCase
from django.core.cache import cache
from datetime import timedelta
from django.utils import timezone
from django.contrib.auth.models import User
from .models import Trip, CompanyProfile, Driver
from django.core.files.uploadedfile import SimpleUploadedFile
from .models import Vehicle


class VehicleTests(TestCase):
    def setUp(self):
        cache.clear()
        self.alice = User.objects.create_user(username='alice', password='test-pass-123')
        self.bob = User.objects.create_user(username='bob', password='test-pass-123')
        self.bob_vehicle = Vehicle.objects.create(owner=self.bob, plate='ZZ999ZZ', kind='truck')

    def auth(self, username):
        response = self.client.post('/api/login/', {'username': username, 'password': 'test-pass-123'})
        return {'HTTP_AUTHORIZATION': 'Bearer ' + response.json()['access']}

    def items(self, response):
        data = response.json()
        return data['results'] if isinstance(data, dict) else data

    def test_create_vehicle_cleans_plate(self):
        response = self.client.post(
            '/api/vehicles/',
            {'plate': 'ab 123 cd', 'kind': 'tractor'},
            **self.auth('alice'),
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['plate'], 'AB123CD')
        self.assertEqual(Vehicle.objects.filter(owner=self.alice).count(), 1)

    def test_duplicate_plate_same_company_rejected(self):
        headers = self.auth('alice')
        self.client.post('/api/vehicles/', {'plate': 'AB123CD', 'kind': 'truck'}, **headers)
        response = self.client.post('/api/vehicles/', {'plate': 'ab 123cd', 'kind': 'truck'}, **headers)
        self.assertEqual(response.status_code, 400)

    def test_same_plate_other_company_allowed(self):
        response = self.client.post(
            '/api/vehicles/',
            {'plate': 'ZZ999ZZ', 'kind': 'truck'},
            **self.auth('alice'),
        )
        self.assertEqual(response.status_code, 201)

    def test_list_only_own_vehicles(self):
        alice_list = self.client.get('/api/vehicles/', **self.auth('alice'))
        bob_list = self.client.get('/api/vehicles/', **self.auth('bob'))
        self.assertEqual(len(self.items(alice_list)), 0)
        self.assertEqual(len(self.items(bob_list)), 1)

    def test_cannot_delete_other_company_vehicle(self):
        response = self.client.delete(
            '/api/vehicles/' + str(self.bob_vehicle.id) + '/',
            **self.auth('alice'),
        )
        self.assertEqual(response.status_code, 404)
        self.assertTrue(Vehicle.objects.filter(id=self.bob_vehicle.id).exists())

    def test_vehicles_require_login(self):
        response = self.client.get('/api/vehicles/')
        self.assertEqual(response.status_code, 401)



class TripModelTests(TestCase):
    def test_code_is_generated_on_save(self):
        trip = Trip.objects.create(origin='Brescia', destination='Milano')
        self.assertEqual(len(trip.code), 8)

    def test_duration_is_none_when_trip_is_not_finished(self):
        trip = Trip.objects.create(origin='Brescia', destination='Milano')
        self.assertIsNone(trip.duration)

    def test_duration_is_calculated_from_times(self):
        start = timezone.now()
        trip = Trip.objects.create(
            origin='Brescia',
            destination='Milano',
            started_at=start,
            finished_at=start + timedelta(hours=2),
        )
        self.assertEqual(trip.duration, timedelta(hours=2))
    def test_code_has_no_confusing_characters(self):
        for _ in range(30):
            trip = Trip.objects.create(origin='Brescia', destination='Milano')
            for char in '01OIL':
                self.assertNotIn(char, trip.code)


class DriverApiTests(TestCase):
    def setUp(self):
        cache.clear()
        self.trip = Trip.objects.create(origin='Brescia', destination='Milano')

    def test_start_changes_status_and_sets_time(self):
        response = self.client.post(
            f'/api/driver/{self.trip.code}/start/',
            {'lat': 45.5416, 'lng': 10.2118},
        )
        self.assertEqual(response.status_code, 200)
        self.trip.refresh_from_db()
        self.assertEqual(self.trip.status, 'started')
        self.assertIsNotNone(self.trip.started_at)
        self.assertEqual(self.trip.start_lat, 45.5416)
        self.assertEqual(self.trip.start_lng, 10.2118)

    def test_cannot_start_without_gps_position(self):
        response = self.client.post(f'/api/driver/{self.trip.code}/start/')
        self.assertEqual(response.status_code, 400)
        self.trip.refresh_from_db()
        self.assertEqual(self.trip.status, 'assigned')

    def test_cannot_start_with_invalid_position(self):
        response = self.client.post(
            f'/api/driver/{self.trip.code}/start/',
            {'lat': 'abc', 'lng': 500},
        )
        self.assertEqual(response.status_code, 400)
        self.trip.refresh_from_db()
        self.assertEqual(self.trip.status, 'assigned')

    def test_cannot_arrive_before_start(self):
        response = self.client.post(f'/api/driver/{self.trip.code}/arrive/')
        self.assertEqual(response.status_code, 400)

class AuthApiTests(TestCase):
    def setUp(self):
        self.trip = Trip.objects.create(origin='Brescia', destination='Milano')
        User.objects.create_user(username='company', password='test-pass-123')

    def test_trip_list_requires_login(self):
        response = self.client.get('/api/trips/')
        self.assertEqual(response.status_code, 401)

    def test_driver_can_see_trip_without_login(self):
        response = self.client.get('/api/driver/' + self.trip.code + '/')
        self.assertEqual(response.status_code, 200)

    def test_login_returns_token(self):
        response = self.client.post(
            '/api/login/',
            {'username': 'company', 'password': 'test-pass-123'},
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn('access', response.json())
        self.assertIn('refresh', response.json())

    def test_login_with_wrong_password_fails(self):
        response = self.client.post(
            '/api/login/',
            {'username': 'company', 'password': 'wrong-password'},
        )
        self.assertEqual(response.status_code, 401)
        self.assertNotIn('token', response.json())

class OwnershipTests(TestCase):
    def setUp(self):
        cache.clear()
        self.alice = User.objects.create_user(username='alice', password='test-pass-123')
        self.bob = User.objects.create_user(username='bob', password='test-pass-123')
        self.trip = Trip.objects.create(origin='Brescia', destination='Milano', owner=self.alice)

    def auth(self, username):
        response = self.client.post('/api/login/', {'username': username, 'password': 'test-pass-123'})
        return {'HTTP_AUTHORIZATION': 'Bearer ' + response.json()['access']}

    def test_user_sees_only_own_trips(self):
        response = self.client.get('/api/trips/', **self.auth('bob'))
        self.assertEqual(response.json(), [])

    def test_owner_sees_own_trip(self):
        response = self.client.get('/api/trips/', **self.auth('alice'))
        self.assertEqual(len(response.json()), 1)

    def test_other_user_cannot_open_trip(self):
        url = f'/api/trips/{self.trip.id}/'
        response = self.client.get(url, **self.auth('bob'))
        self.assertEqual(response.status_code, 404)
        
    def test_created_trip_gets_owner(self):
        response = self.client.post(
            '/api/trips/',
            {'origin': 'Pavia', 'destination': 'Lodi'},
            **self.auth('bob'),
        )
        self.assertEqual(response.status_code, 201)
        trip = Trip.objects.get(code=response.json()['code'])
        self.assertEqual(trip.owner, self.bob)

    def test_logout_blacklists_the_refresh_token(self):
        login = self.client.post(
            '/api/login/',
            {'username': 'alice', 'password': 'test-pass-123'},
        )
        refresh = login.json()['refresh']
        response = self.client.post('/api/logout/', {'refresh': refresh})
        self.assertEqual(response.status_code, 204)
        response = self.client.post('/api/refresh/', {'refresh': refresh})
        self.assertEqual(response.status_code, 401)

    def test_refresh_gives_a_new_access_token(self):
        login = self.client.post(
            '/api/login/',
            {'username': 'alice', 'password': 'test-pass-123'},
        )
        refresh = login.json()['refresh']
        response = self.client.post('/api/refresh/', {'refresh': refresh})
        self.assertEqual(response.status_code, 200)
        self.assertIn('access', response.json())
    def test_company_cannot_set_status_or_code(self):
        response = self.client.post(
            '/api/trips/',
            {
                'origin': 'Pavia',
                'destination': 'Lodi',
                'status': 'finished',
                'code': 'HACKED12',
            },
            **self.auth('bob'),
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['status'], 'assigned')
        self.assertNotEqual(response.json()['code'], 'HACKED12')

class LoginThrottleTests(TestCase):
    def setUp(self):
        cache.clear()
        User.objects.create_user(username='company', password='test-pass-123')

    def test_too_many_login_attempts_are_blocked(self):
        data = {'username': 'company', 'password': 'wrong'}
        for _ in range(5):
            response = self.client.post('/api/login/', data)
            self.assertEqual(response.status_code, 401)
        response = self.client.post('/api/login/', data)
        self.assertEqual(response.status_code, 429)

class DriverThrottleTests(TestCase):
    def setUp(self):
        cache.clear()
        self.trip = Trip.objects.create(origin='Brescia', destination='Milano')

    def test_driver_requests_are_limited(self):
        url = f'/api/driver/{self.trip.code}/'
        for _ in range(60):
            response = self.client.get(url)
            self.assertEqual(response.status_code, 200)
        response = self.client.get(url)
        self.assertEqual(response.status_code, 429)

class CodeExpiryTests(TestCase):
    def setUp(self):
        cache.clear()

    def make_finished_trip(self, hours_ago):
        trip = Trip.objects.create(origin='A', destination='B')
        trip.status = 'finished'
        trip.finished_at = timezone.now() - timedelta(hours=hours_ago)
        trip.save()
        return trip

    def test_recent_finished_trip_is_still_visible(self):
        trip = self.make_finished_trip(1)
        response = self.client.get('/api/driver/' + trip.code + '/')
        self.assertEqual(response.status_code, 200)

    def test_old_finished_trip_is_not_found(self):
        trip = self.make_finished_trip(25)
        response = self.client.get('/api/driver/' + trip.code + '/')
        self.assertEqual(response.status_code, 404)


class MeApiTests(TestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user(
            username='acme', password='pass12345pass'
        )

    def headers(self):
        response = self.client.post(
            '/api/login/', {'username': 'acme', 'password': 'pass12345pass'}
        )
        return {'HTTP_AUTHORIZATION': 'Bearer ' + response.json()['access']}

    def test_me_requires_login(self):
        response = self.client.get('/api/me/')
        self.assertEqual(response.status_code, 401)

    def test_me_returns_company_name(self):
        CompanyProfile.objects.create(user=self.user, name='Ali Transport')
        response = self.client.get('/api/me/', **self.headers())
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['company_name'], 'Ali Transport')

    def test_me_company_name_is_empty_without_profile(self):
        response = self.client.get('/api/me/', **self.headers())
        self.assertEqual(response.json()['company_name'], '')

        
    def test_me_returns_depot(self):
        CompanyProfile.objects.create(
            user=self.user, name='Ali Transport', depot_name='Base Brescia'
        )
        response = self.client.get('/api/me/', **self.headers())
        self.assertEqual(response.json()['depot_name'], 'Base Brescia')
        self.assertEqual(response.json()['depot_address'], '')

    def test_me_patch_saves_depot(self):
        CompanyProfile.objects.create(user=self.user, name='Ali Transport')
        response = self.client.patch(
            '/api/me/',
            {
                'depot_name': ' Base Brescia ',
                'depot_address': 'Via Roma 1, Brescia',
                'depot_phone': '030 123456',
            },
            content_type='application/json',
            **self.headers(),
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data['depot_name'], 'Base Brescia')
        self.assertEqual(data['depot_address'], 'Via Roma 1, Brescia')
        self.assertEqual(data['depot_phone'], '030 123456')

    def test_me_patch_requires_login(self):
        response = self.client.patch(
            '/api/me/', {'depot_name': 'X'}, content_type='application/json'
        )
        self.assertEqual(response.status_code, 401)

    def test_me_patch_cuts_long_phone(self):
        CompanyProfile.objects.create(user=self.user, name='Ali Transport')
        response = self.client.patch(
            '/api/me/',
            {'depot_phone': '1' * 50},
            content_type='application/json',
            **self.headers(),
        )
        self.assertEqual(len(response.json()['depot_phone']), 30)

    
    def test_me_patch_creates_missing_profile(self):
        response = self.client.patch(
            '/api/me/',
            {'depot_name': 'Base Brescia'},
            content_type='application/json',
            **self.headers(),
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data['depot_name'], 'Base Brescia')
        self.assertEqual(data['company_name'], 'acme')

class DriverModelTests(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user(
            username='acme', password='pass12345pass'
        )

    def make(self, first, last):
        return Driver.objects.create(
            owner=self.owner, first_name=first, last_name=last
        )

    def test_code_has_10_characters(self):
        self.assertEqual(len(self.make('Mohamed Ali', 'Ghabi').code), 10)

    def test_code_starts_with_initials(self):
        self.assertTrue(self.make('Mohamed Ali', 'Ghabi').code.startswith('MAG'))

    def test_code_ignores_accents(self):
        self.assertTrue(self.make('José', 'Núñez').code.startswith('JNO'))

    def test_short_name_is_padded(self):
        self.assertTrue(self.make('Al', 'Xu').code.startswith('AXL'))

    def test_random_part_has_no_confusing_characters(self):
        for _ in range(30):
            code = self.make('Ali', 'Rossi').code
            for char in '01OIL':
                self.assertNotIn(char, code[3:])

    def test_codes_are_unique(self):
        codes = {self.make('Ali', 'Rossi').code for _ in range(20)}
        self.assertEqual(len(codes), 20)

class TripDriverTests(TestCase):
    def setUp(self):
        cache.clear()
        self.alice = User.objects.create_user(username='alice', password='test-pass-123')
        self.bob = User.objects.create_user(username='bob', password='test-pass-123')
        self.alice_driver = Driver.objects.create(owner=self.alice, first_name='Anna', last_name='Rossi')
        self.bob_driver = Driver.objects.create(owner=self.bob, first_name='Bruno', last_name='Verdi')

    def auth(self, username):
        response = self.client.post('/api/login/', {'username': username, 'password': 'test-pass-123'})
        return {'HTTP_AUTHORIZATION': 'Bearer ' + response.json()['access']}

    def test_can_assign_own_driver(self):
        response = self.client.post(
            '/api/trips/',
            {'origin': 'Pavia', 'destination': 'Lodi', 'driver': self.alice_driver.id},
            **self.auth('alice'),
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['driver_name'], 'Anna Rossi')

    def test_cannot_assign_other_company_driver(self):
        response = self.client.post(
            '/api/trips/',
            {'origin': 'Pavia', 'destination': 'Lodi', 'driver': self.bob_driver.id},
            **self.auth('alice'),
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(Trip.objects.count(), 0)

    def test_trip_without_driver_has_empty_name(self):
        response = self.client.post(
            '/api/trips/',
            {'origin': 'Pavia', 'destination': 'Lodi'},
            **self.auth('alice'),
        )
        self.assertEqual(response.json()['driver_name'], '')

class CompanyDriversTests(TestCase):
    def setUp(self):
        cache.clear()
        self.alice = User.objects.create_user(username='alice', password='test-pass-123')
        self.bob = User.objects.create_user(username='bob', password='test-pass-123')
        self.bob_driver = Driver.objects.create(owner=self.bob, first_name='Bruno', last_name='Verdi')

    def auth(self, username):
        response = self.client.post('/api/login/', {'username': username, 'password': 'test-pass-123'})
        return {'HTTP_AUTHORIZATION': 'Bearer ' + response.json()['access']}

    def test_create_driver_gets_code_and_owner(self):
        response = self.client.post(
            '/api/drivers/',
            {'first_name': 'Anna', 'last_name': 'Rossi'},
            **self.auth('alice'),
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(len(response.json()['code']), 10)
        self.assertEqual(Driver.objects.get(first_name='Anna').owner, self.alice)

    def test_company_sees_only_own_drivers(self):
        response = self.client.get('/api/drivers/', **self.auth('alice'))
        self.assertEqual(response.json(), [])

    def test_cannot_edit_other_company_driver(self):
        response = self.client.patch(
            f'/api/drivers/{self.bob_driver.id}/',
            {'active': False},
            content_type='application/json',
            **self.auth('alice'),
        )
        self.assertEqual(response.status_code, 404)

    def test_cannot_delete_driver(self):
        response = self.client.delete(
            f'/api/drivers/{self.bob_driver.id}/',
            **self.auth('bob'),
        )
        self.assertEqual(response.status_code, 405)

    def test_anonymous_cannot_list_drivers(self):
        response = self.client.get('/api/drivers/')
        self.assertEqual(response.status_code, 401)

class DriverProfileTests(TestCase):
    def setUp(self):
        cache.clear()
        self.company = User.objects.create_user(username='alice', password='test-pass-123')
        self.driver = Driver.objects.create(owner=self.company, first_name='Anna', last_name='Rossi')
        self.other = Driver.objects.create(owner=self.company, first_name='Bruno', last_name='Verdi')

    def profile(self, code):
        return self.client.post('/api/driver-profile/', {'code': code})

    def make_trip(self, driver, **kwargs):
        return Trip.objects.create(origin='A', destination='B', driver=driver, **kwargs)

    def test_profile_with_valid_code(self):
        self.make_trip(self.driver)
        response = self.profile(self.driver.code)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['name'], 'Anna Rossi')
        self.assertEqual(len(response.json()['trips']), 1)

    def test_profile_includes_company_and_code(self):
        CompanyProfile.objects.create(user=self.company, name='Alice Transport', logo_text='AT')
        data = self.profile(self.driver.code).json()
        self.assertEqual(data['company_name'], 'Alice Transport')
        self.assertEqual(data['logo_text'], 'AT')
        self.assertEqual(data['code'], self.driver.code)

    def test_profile_without_company_has_empty_name(self):
        data = self.profile(self.driver.code).json()
        self.assertEqual(data['company_name'], '')
        self.assertEqual(data['logo_text'], '')

    def test_profile_includes_trip_note(self):
        self.make_trip(self.driver, note='Scarico in ritardo')
        data = self.profile(self.driver.code).json()
        self.assertEqual(data['trips'][0]['note'], 'Scarico in ritardo')

    def test_code_with_dash_and_lowercase_works(self):
        code = self.driver.code[:3] + '-' + self.driver.code[3:]
        response = self.profile(code.lower())
        self.assertEqual(response.status_code, 200)

    def test_wrong_code_is_rejected(self):
        response = self.profile('ZZZZZZZZZZ')
        self.assertEqual(response.status_code, 404)

    def test_inactive_driver_is_rejected(self):
        self.driver.active = False
        self.driver.save()
        response = self.profile(self.driver.code)
        self.assertEqual(response.status_code, 404)

    def test_only_own_trips_are_listed(self):
        mine = self.make_trip(self.driver)
        self.make_trip(self.other)
        response = self.profile(self.driver.code)
        codes = [trip['code'] for trip in response.json()['trips']]
        self.assertEqual(codes, [mine.code])

    def test_trips_are_sorted_by_time(self):
        now = timezone.now()
        later = self.make_trip(self.driver, planned_start=now + timedelta(hours=2))
        sooner = self.make_trip(self.driver, planned_start=now + timedelta(hours=1))
        response = self.profile(self.driver.code)
        codes = [trip['code'] for trip in response.json()['trips']]
        self.assertEqual(codes, [sooner.code, later.code])

    def test_old_finished_trip_is_hidden(self):
        now = timezone.now()
        self.make_trip(
            self.driver,
            status='finished',
            finished_at=now,
            planned_start=now - timedelta(days=2),
        )
        response = self.profile(self.driver.code)
        self.assertEqual(response.json()['trips'], [])

    def test_trip_beyond_one_week_is_hidden(self):
        now = timezone.now()
        self.make_trip(self.driver, planned_start=now + timedelta(days=10))
        response = self.profile(self.driver.code)
        self.assertEqual(response.json()['trips'], [])

class DriverMessageTests(TestCase):
    def setUp(self):
        cache.clear()
        self.alice = User.objects.create_user(username='alice', password='test-pass-123')
        self.bob = User.objects.create_user(username='bob', password='test-pass-123')
        self.driver = Driver.objects.create(owner=self.alice, first_name='Anna', last_name='Rossi')
        self.bob_driver = Driver.objects.create(owner=self.bob, first_name='Bruno', last_name='Verdi')

    def auth(self, username):
        response = self.client.post('/api/login/', {'username': username, 'password': 'test-pass-123'})
        return {'HTTP_AUTHORIZATION': 'Bearer ' + response.json()['access']}

    def send(self, driver, text, user='alice'):
        return self.client.post(
            f'/api/drivers/{driver.id}/message/',
            {'text': text},
            **self.auth(user),
        )

    def profile(self):
        return self.client.post('/api/driver-profile/', {'code': self.driver.code}).json()

    def test_company_can_message_own_driver(self):
        response = self.send(self.driver, 'Scarico in ritardo')
        self.assertEqual(response.status_code, 201)
        data = self.profile()
        self.assertEqual(data['unread'], 1)
        self.assertEqual(data['messages'][0]['text'], 'Scarico in ritardo')

    def test_cannot_message_other_company_driver(self):
        response = self.send(self.bob_driver, 'Ciao')
        self.assertEqual(response.status_code, 404)

    def test_empty_message_is_rejected(self):
        response = self.send(self.driver, '   ')
        self.assertEqual(response.status_code, 400)

    def test_message_too_long_is_rejected(self):
        response = self.send(self.driver, 'a' * 301)
        self.assertEqual(response.status_code, 400)

    def test_mark_messages_as_read(self):
        self.send(self.driver, 'Uno')
        self.client.post('/api/driver-messages/read/', {'code': self.driver.code})
        self.assertEqual(self.profile()['unread'], 0)

    def test_read_with_wrong_code_is_rejected(self):
        response = self.client.post('/api/driver-messages/read/', {'code': 'ZZZZZZZZZZ'})
        self.assertEqual(response.status_code, 404)

class DriverAudioTests(TestCase):
    def setUp(self):
        cache.clear()
        self.alice = User.objects.create_user(username='alice', password='test-pass-123')
        self.driver = Driver.objects.create(owner=self.alice, first_name='Anna', last_name='Rossi')
        response = self.client.post('/api/login/', {'username': 'alice', 'password': 'test-pass-123'})
        self.headers = {'HTTP_AUTHORIZATION': 'Bearer ' + response.json()['access']}

    def send_audio(self, content, content_type='audio/webm'):
        file = SimpleUploadedFile('voice.webm', content, content_type=content_type)
        return self.client.post(
            f'/api/drivers/{self.driver.id}/message/',
            {'audio': file},
            **self.headers,
        )

    def test_company_can_send_audio_only(self):
        content = b'fake-audio-bytes' * 10
        response = self.send_audio(content)
        self.assertEqual(response.status_code, 201)
        message = self.driver.messages.first()
        self.assertEqual(bytes(message.audio), content)
        self.assertEqual(message.audio_type, 'audio/webm')
        self.assertEqual(message.text, '')

    def test_audio_too_big_is_rejected(self):
        response = self.send_audio(b'0' * (1024 * 1024 + 1))
        self.assertEqual(response.status_code, 400)

    def test_non_audio_file_is_rejected(self):
        response = self.send_audio(b'hello', content_type='text/plain')
        self.assertEqual(response.status_code, 400)

    def test_message_without_text_or_audio_is_rejected(self):
        response = self.client.post(
            f'/api/drivers/{self.driver.id}/message/',
            {},
            **self.headers,
        )
        self.assertEqual(response.status_code, 400)

class DriverProfileMessagesTests(TestCase):
    def setUp(self):
        cache.clear()
        self.alice = User.objects.create_user(username='alice', password='test-pass-123')
        self.driver = Driver.objects.create(owner=self.alice, first_name='Anna', last_name='Rossi')

    def profile(self):
        return self.client.post('/api/driver-profile/', {'code': self.driver.code}).json()

    def test_profile_flags_audio_messages_without_sending_audio(self):
        self.driver.messages.create(text='Ciao')
        self.driver.messages.create(audio=b'abc', audio_type='audio/webm')
        messages = self.profile()['messages']
        self.assertEqual(sorted(m['has_audio'] for m in messages), [False, True])
        for message in messages:
            self.assertNotIn('audio', message)

    def test_driver_own_messages_are_not_unread(self):
        self.driver.messages.create(text='Da autista', sender='driver')
        self.assertEqual(self.profile()['unread'], 0)
        self.driver.messages.create(text="Dall'azienda", sender='company')
        self.assertEqual(self.profile()['unread'], 1)

    def test_marking_read_keeps_driver_messages_unread_for_company(self):
        mine = self.driver.messages.create(text='Da autista', sender='driver')
        self.driver.messages.create(text="Dall'azienda", sender='company')
        self.client.post('/api/driver-messages/read/', {'code': self.driver.code})
        mine.refresh_from_db()
        self.assertFalse(mine.read)
        self.assertEqual(self.profile()['unread'], 0)

class AudioEndpointsTests(TestCase):
    def setUp(self):
        cache.clear()
        self.alice = User.objects.create_user(username='alice', password='test-pass-123')
        self.bob = User.objects.create_user(username='bob', password='test-pass-123')
        self.driver = Driver.objects.create(owner=self.alice, first_name='Anna', last_name='Rossi')
        self.other = Driver.objects.create(owner=self.alice, first_name='Carlo', last_name='Neri')
        self.voice = self.driver.messages.create(audio=b'voice-bytes', audio_type='audio/webm')
        self.text_only = self.driver.messages.create(text='Solo testo')

    def auth(self, username):
        response = self.client.post('/api/login/', {'username': username, 'password': 'test-pass-123'})
        return {'HTTP_AUTHORIZATION': 'Bearer ' + response.json()['access']}

    def listen(self, message, code):
        return self.client.post(f'/api/driver-messages/{message.id}/audio/', {'code': code})

    def test_driver_can_listen_to_own_audio(self):
        response = self.listen(self.voice, self.driver.code)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.content, b'voice-bytes')
        self.assertEqual(response['Content-Type'], 'audio/webm')

    def test_driver_cannot_listen_to_audio_of_another_driver(self):
        response = self.listen(self.voice, self.other.code)
        self.assertEqual(response.status_code, 404)

    def test_text_message_has_no_audio_to_listen(self):
        response = self.listen(self.text_only, self.driver.code)
        self.assertEqual(response.status_code, 404)

    def test_company_can_listen_to_audio_of_own_driver(self):
        response = self.client.get(f'/api/messages/{self.voice.id}/audio/', **self.auth('alice'))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.content, b'voice-bytes')

    def test_company_cannot_listen_to_audio_of_other_company(self):
        response = self.client.get(f'/api/messages/{self.voice.id}/audio/', **self.auth('bob'))
        self.assertEqual(response.status_code, 404)

    def test_driver_can_send_voice_reply(self):
        file = SimpleUploadedFile('voice.webm', b'reply-bytes', content_type='audio/webm')
        response = self.client.post(
            '/api/driver-messages/send/',
            {'code': self.driver.code, 'audio': file},
        )
        self.assertEqual(response.status_code, 201)
        reply = self.driver.messages.filter(sender='driver').first()
        self.assertEqual(bytes(reply.audio), b'reply-bytes')

    def test_driver_can_send_quick_text_reply(self):
        response = self.client.post(
            '/api/driver-messages/send/',
            {'code': self.driver.code, 'text': 'OK'},
        )
        self.assertEqual(response.status_code, 201)
        reply = self.driver.messages.filter(sender='driver').first()
        self.assertEqual(reply.text, 'OK')

    def test_send_with_wrong_code_is_rejected(self):
        response = self.client.post(
            '/api/driver-messages/send/',
            {'code': 'ZZZZZZZZZZ', 'text': 'OK'},
        )
        self.assertEqual(response.status_code, 404)

class CompanyConversationTests(TestCase):
    def setUp(self):
        cache.clear()
        self.alice = User.objects.create_user(username='alice', password='test-pass-123')
        self.bob = User.objects.create_user(username='bob', password='test-pass-123')
        self.driver = Driver.objects.create(owner=self.alice, first_name='Anna', last_name='Rossi')
        self.driver.messages.create(text="Dall'azienda", sender='company')
        self.driver.messages.create(text='OK', sender='driver')

    def auth(self, username):
        response = self.client.post('/api/login/', {'username': username, 'password': 'test-pass-123'})
        return {'HTTP_AUTHORIZATION': 'Bearer ' + response.json()['access']}

    def test_company_sees_conversation_with_both_senders(self):
        response = self.client.get(f'/api/drivers/{self.driver.id}/conversation/', **self.auth('alice'))
        self.assertEqual(response.status_code, 200)
        senders = {m['sender'] for m in response.json()}
        self.assertEqual(senders, {'company', 'driver'})

    def test_other_company_cannot_see_conversation(self):
        response = self.client.get(f'/api/drivers/{self.driver.id}/conversation/', **self.auth('bob'))
        self.assertEqual(response.status_code, 404)

    def test_conversation_requires_login(self):
        response = self.client.get(f'/api/drivers/{self.driver.id}/conversation/')
        self.assertIn(response.status_code, (401, 403))

    def test_driver_list_shows_unread_replies(self):
        response = self.client.get('/api/drivers/', **self.auth('alice'))
        self.assertEqual(response.json()[0]['unread_replies'], 1)

    def test_company_can_mark_replies_as_read(self):
        headers = self.auth('alice')
        response = self.client.post(f'/api/drivers/{self.driver.id}/replies-read/', **headers)
        self.assertEqual(response.status_code, 200)
        drivers = self.client.get('/api/drivers/', **headers).json()
        self.assertEqual(drivers[0]['unread_replies'], 0)

    def test_other_company_cannot_mark_replies_as_read(self):
        response = self.client.post(f'/api/drivers/{self.driver.id}/replies-read/', **self.auth('bob'))
        self.assertEqual(response.status_code, 404)

class TripVehicleTests(TestCase):
    def setUp(self):
        cache.clear()
        self.alice = User.objects.create_user(username='alice', password='test-pass-123')
        self.bob = User.objects.create_user(username='bob', password='test-pass-123')
        self.alice_vehicle = Vehicle.objects.create(owner=self.alice, plate='AA111AA', kind='truck')
        self.bob_vehicle = Vehicle.objects.create(owner=self.bob, plate='BB222BB', kind='truck')

    def auth(self, username):
        response = self.client.post('/api/login/', {'username': username, 'password': 'test-pass-123'})
        return {'HTTP_AUTHORIZATION': 'Bearer ' + response.json()['access']}

    def test_trip_with_own_vehicle(self):
        response = self.client.post(
            '/api/trips/',
            {'origin': 'Brescia', 'destination': 'Milano', 'vehicle': self.alice_vehicle.id},
            **self.auth('alice'),
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['vehicle_plate'], 'AA111AA')

    def test_trip_with_other_company_vehicle_rejected(self):
        response = self.client.post(
            '/api/trips/',
            {'origin': 'Brescia', 'destination': 'Milano', 'vehicle': self.bob_vehicle.id},
            **self.auth('alice'),
        )
        self.assertEqual(response.status_code, 400)

    def test_trip_without_vehicle_still_works(self):
        response = self.client.post(
            '/api/trips/',
            {'origin': 'Brescia', 'destination': 'Milano'},
            **self.auth('alice'),
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['vehicle_plate'], '')
        self.assertEqual(response.json()['vehicle_kind'], '')

class TripTrailerTests(TestCase):
    def setUp(self):
        cache.clear()
        self.alice = User.objects.create_user(username='alice', password='test-pass-123')
        self.bob = User.objects.create_user(username='bob', password='test-pass-123')
        self.tractor = Vehicle.objects.create(owner=self.alice, plate='TT111TT', kind='tractor')
        self.trailer = Vehicle.objects.create(owner=self.alice, plate='RR222RR', kind='trailer')
        self.bob_trailer = Vehicle.objects.create(owner=self.bob, plate='RR333RR', kind='trailer')

    def auth(self, username):
        response = self.client.post('/api/login/', {'username': username, 'password': 'test-pass-123'})
        return {'HTTP_AUTHORIZATION': 'Bearer ' + response.json()['access']}

    def test_trip_with_tractor_and_trailer(self):
        response = self.client.post(
            '/api/trips/',
            {'origin': 'Brescia', 'destination': 'Milano', 'vehicle': self.tractor.id, 'trailer': self.trailer.id},
            **self.auth('alice'),
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['vehicle_plate'], 'TT111TT')
        self.assertEqual(response.json()['trailer_plate'], 'RR222RR')
        self.assertEqual(response.json()['vehicle_kind'], 'tractor')

    def test_trip_with_other_company_trailer_rejected(self):
        response = self.client.post(
            '/api/trips/',
            {'origin': 'Brescia', 'destination': 'Milano', 'trailer': self.bob_trailer.id},
            **self.auth('alice'),
        )
        self.assertEqual(response.status_code, 400)

    def test_trip_without_trailer_still_works(self):
        response = self.client.post(
            '/api/trips/',
            {'origin': 'Brescia', 'destination': 'Milano', 'vehicle': self.tractor.id},
            **self.auth('alice'),
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['trailer_plate'], '')



class TripDeleteTests(TestCase):
    def setUp(self):
        cache.clear()
        self.alice = User.objects.create_user(username='alice', password='test-pass-123')
        self.bob = User.objects.create_user(username='bob', password='test-pass-123')

    def auth(self, username):
        response = self.client.post('/api/login/', {'username': username, 'password': 'test-pass-123'})
        return {'HTTP_AUTHORIZATION': 'Bearer ' + response.json()['access']}

    def make_trip(self, username):
        response = self.client.post(
            '/api/trips/',
            {'origin': 'Brescia', 'destination': 'Milano'},
            **self.auth(username),
        )
        return response.json()['id']

    def test_delete_assigned_trip(self):
        trip_id = self.make_trip('alice')
        response = self.client.delete('/api/trips/' + str(trip_id) + '/', **self.auth('alice'))
        self.assertEqual(response.status_code, 204)
        self.assertFalse(Trip.objects.filter(id=trip_id).exists())

    def test_cannot_delete_started_trip(self):
        trip_id = self.make_trip('alice')
        Trip.objects.filter(id=trip_id).update(status='started')
        response = self.client.delete('/api/trips/' + str(trip_id) + '/', **self.auth('alice'))
        self.assertEqual(response.status_code, 400)
        self.assertTrue(Trip.objects.filter(id=trip_id).exists())

    def test_cannot_delete_other_company_trip(self):
        trip_id = self.make_trip('bob')
        response = self.client.delete('/api/trips/' + str(trip_id) + '/', **self.auth('alice'))
        self.assertEqual(response.status_code, 404)



from .models import FuelStop


class FuelStopTests(TestCase):
    def setUp(self):
        cache.clear()
        self.alice = User.objects.create_user(username='alice', password='test-pass-123')
        self.bob = User.objects.create_user(username='bob', password='test-pass-123')
        self.vehicle = Vehicle.objects.create(owner=self.alice, plate='AA111AA', kind='truck')
        self.other_vehicle = Vehicle.objects.create(owner=self.alice, plate='AA222AA', kind='van')
        self.driver = Driver.objects.create(owner=self.alice, first_name='Mario', last_name='Rossi')
        self.code = self.driver.code
        Trip.objects.create(
            owner=self.alice,
            origin='Brescia',
            destination='Milano',
            driver=self.driver,
            vehicle=self.vehicle,
        )

    def auth(self, username):
        response = self.client.post('/api/login/', {'username': username, 'password': 'test-pass-123'})
        return {'HTTP_AUTHORIZATION': 'Bearer ' + response.json()['access']}

    def add_fuel(self, **extra):
        data = {'code': self.code, 'vehicle': self.vehicle.id, 'litres': '85.50'}
        data.update(extra)
        return self.client.post('/api/driver-fuel/', data)

    def test_driver_adds_fuel_stop(self):
        response = self.add_fuel(amount='120.30', odometer_km=123456)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(FuelStop.objects.count(), 1)
        self.assertEqual(response.json()['driver_name'], 'Mario Rossi')

    def test_vehicle_not_in_driver_trips_rejected(self):
        response = self.add_fuel(vehicle=self.other_vehicle.id)
        self.assertEqual(response.status_code, 400)
        self.assertEqual(FuelStop.objects.count(), 0)

    def test_wrong_code_rejected(self):
        response = self.add_fuel(code='XXXXXXXXXX')
        self.assertEqual(response.status_code, 404)

    def test_litres_must_be_positive(self):
        response = self.add_fuel(litres='0')
        self.assertEqual(response.status_code, 400)

    def test_company_sees_own_fuel_stops(self):
        self.add_fuel()
        response = self.client.get('/api/fuel/', **self.auth('alice'))
        self.assertEqual(len(response.json()), 1)

    def test_other_company_sees_nothing(self):
        self.add_fuel()
        response = self.client.get('/api/fuel/', **self.auth('bob'))
        self.assertEqual(len(response.json()), 0)


class TripStopTests(TestCase):
    def setUp(self):
        cache.clear()
        self.alice = User.objects.create_user(username='alice', password='test-pass-123')

    def auth(self, username):
        response = self.client.post('/api/login/', {'username': username, 'password': 'test-pass-123'})
        return {'HTTP_AUTHORIZATION': 'Bearer ' + response.json()['access']}

    def post_trip(self, data):
        return self.client.post(
            '/api/trips/',
            data,
            content_type='application/json',
            **self.auth('alice'),
        )

    def test_trip_with_stops(self):
        response = self.post_trip(
            {
                'origin': 'Base',
                'destination': 'MD',
                'stops': [
                    {'name': 'MD', 'address': 'Via San Giovanni 16, Verona', 'phone': '045 111222'},
                    {'name': 'Conad', 'address': 'Via Roma 1, Mantova'},
                ],
            }
        )
        self.assertEqual(response.status_code, 201)
        stops = response.json()['stops']
        self.assertEqual(len(stops), 2)
        self.assertEqual(stops[0]['position'], 1)
        self.assertEqual(stops[0]['name'], 'MD')
        self.assertEqual(stops[1]['position'], 2)
        self.assertEqual(stops[1]['phone'], '')

    def test_trip_without_stops_still_works(self):
        response = self.post_trip({'origin': 'Brescia', 'destination': 'Milano'})
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['stops'], [])

    def test_stop_needs_name_and_address(self):
        response = self.post_trip(
            {'origin': 'Base', 'destination': 'MD', 'stops': [{'name': 'MD'}]}
        )
        self.assertEqual(response.status_code, 400)

    def test_stop_position_is_set_by_server(self):
        response = self.post_trip(
            {
                'origin': 'Base',
                'destination': 'MD',
                'stops': [{'name': 'MD', 'address': 'Via Roma 1, Verona', 'position': 9}],
            }
        )
        self.assertEqual(response.json()['stops'][0]['position'], 1)

    
    def make_started_trip(self):
        self.post_trip(
            {
                'origin': 'Base',
                'destination': 'MD',
                'stops': [
                    {'name': 'MD', 'address': 'Via Roma 1, Verona'},
                    {'name': 'Conad', 'address': 'Via Roma 2, Mantova'},
                ],
            }
        )
        trip = Trip.objects.get()
        self.client.post(
            f'/api/driver/{trip.code}/start/',
            {'lat': 45.5, 'lng': 10.2},
            content_type='application/json',
        )
        return trip

    def test_stop_arrival_goes_in_order(self):
        trip = self.make_started_trip()
        url = f'/api/driver/{trip.code}/stop-arrive/'
        first = self.client.post(url)
        self.assertEqual(first.status_code, 200)
        stops = first.json()['stops']
        self.assertIsNotNone(stops[0]['arrived_at'])
        self.assertIsNone(stops[1]['arrived_at'])
        second = self.client.post(url)
        self.assertIsNotNone(second.json()['stops'][1]['arrived_at'])

    def test_stop_arrival_fails_when_no_stops_left(self):
        trip = self.make_started_trip()
        url = f'/api/driver/{trip.code}/stop-arrive/'
        self.client.post(url)
        self.client.post(url)
        self.assertEqual(self.client.post(url).status_code, 400)

    def test_stop_arrival_needs_started_trip(self):
        self.post_trip(
            {
                'origin': 'Base',
                'destination': 'MD',
                'stops': [{'name': 'MD', 'address': 'Via Roma 1, Verona'}],
            }
        )
        trip = Trip.objects.get()
        response = self.client.post(f'/api/driver/{trip.code}/stop-arrive/')
        self.assertEqual(response.status_code, 400)

    
    def get_book(self, username='alice'):
        return self.client.get('/api/stop-book/', **self.auth(username))

    def test_stop_book_requires_login(self):
        response = self.client.get('/api/stop-book/')
        self.assertIn(response.status_code, [401, 403])

    def test_stop_book_has_no_duplicates_and_newest_wins(self):
        self.post_trip(
            {
                'origin': 'Base',
                'destination': 'MD',
                'stops': [
                    {'name': 'MD', 'address': 'Via Roma 1, Verona'},
                    {'name': 'Conad', 'address': 'Via Roma 2, Mantova'},
                ],
            }
        )
        self.post_trip(
            {
                'origin': 'Base',
                'destination': 'md',
                'stops': [{'name': 'md', 'address': 'Via Nuova 5, Verona'}],
            }
        )
        book = self.get_book().json()
        self.assertEqual([stop['name'] for stop in book], ['md', 'Conad'])
        self.assertEqual(book[0]['address'], 'Via Nuova 5, Verona')

    def test_stop_book_is_private_to_each_company(self):
        User.objects.create_user(username='bob', password='test-pass-123')
        self.post_trip(
            {
                'origin': 'Base',
                'destination': 'MD',
                'stops': [{'name': 'MD', 'address': 'Via Roma 1, Verona'}],
            }
        )
        self.assertEqual(self.get_book('bob').json(), [])




class FuelSummaryTests(TestCase):
    def setUp(self):
        cache.clear()
        self.alice = User.objects.create_user(username='alice', password='test-pass-123')
        self.bob = User.objects.create_user(username='bob', password='test-pass-123')
        self.truck = Vehicle.objects.create(owner=self.alice, plate='AA111AA', kind='truck')
        self.van = Vehicle.objects.create(owner=self.alice, plate='AA222AA', kind='van')
        self.bob_truck = Vehicle.objects.create(owner=self.bob, plate='BB222BB', kind='truck')

    def auth(self, username):
        response = self.client.post('/api/login/', {'username': username, 'password': 'test-pass-123'})
        return {'HTTP_AUTHORIZATION': 'Bearer ' + response.json()['access']}

    def add_stop(self, vehicle, litres, amount, when):
        from datetime import datetime
        from django.utils import timezone

        stop = FuelStop.objects.create(vehicle=vehicle, litres=litres, amount=amount)
        moment = timezone.make_aware(datetime(*when, 12, 0))
        FuelStop.objects.filter(pk=stop.pk).update(created_at=moment)
        return stop

    def get_summary(self, month='', username='alice'):
        return self.client.get('/api/fuel-summary/?month=' + month, **self.auth(username))

    def test_summary_requires_login(self):
        response = self.client.get('/api/fuel-summary/')
        self.assertIn(response.status_code, [401, 403])

    def test_summary_adds_up_litres_amount_and_fills(self):
        self.add_stop(self.truck, '50.00', '80.00', (2027, 1, 10))
        self.add_stop(self.truck, '30.00', '50.50', (2027, 1, 20))
        self.add_stop(self.van, '20.00', None, (2027, 1, 5))
        data = self.get_summary('2027-01').json()
        self.assertEqual(data['month'], '2027-01')
        self.assertEqual(data['litres'], 100.0)
        self.assertEqual(data['amount'], 130.5)
        self.assertEqual(data['fills'], 3)
        self.assertEqual(data['vehicles'][0]['plate'], 'AA111AA')
        self.assertEqual(data['vehicles'][0]['litres'], 80.0)
        self.assertEqual(data['vehicles'][0]['fills'], 2)
        self.assertEqual(data['vehicles'][1]['plate'], 'AA222AA')
        self.assertEqual(data['vehicles'][1]['amount'], 0.0)

    def test_summary_keeps_months_apart(self):
        self.add_stop(self.truck, '40.00', '60.00', (2026, 12, 31))
        self.add_stop(self.truck, '25.00', '40.00', (2027, 1, 1))
        december = self.get_summary('2026-12').json()
        january = self.get_summary('2027-01').json()
        self.assertEqual(december['litres'], 40.0)
        self.assertEqual(january['litres'], 25.0)

    def test_summary_is_private_to_each_company(self):
        self.add_stop(self.truck, '50.00', '80.00', (2027, 1, 10))
        data = self.get_summary('2027-01', 'bob').json()
        self.assertEqual(data['fills'], 0)
        self.assertEqual(data['vehicles'], [])

    def test_summary_with_bad_month_uses_current_month(self):
        from django.utils import timezone

        response = self.get_summary('abc')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['month'], timezone.localdate().strftime('%Y-%m'))
        
        
        
        
        


