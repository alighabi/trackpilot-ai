# Track Pilot

[![Tests](https://github.com/alighabi/trackpilot-ai/actions/workflows/tests.yml/badge.svg)](https://github.com/alighabi/trackpilot-ai/actions/workflows/tests.yml)

Trip management app for transport companies and their drivers.

A company plans trips, assigns them to drivers and vehicles, and follows their status during the day. Each driver enters with a personal code, sees his own trips and records start, arrival and finish. The duration is calculated automatically.

![Track Pilot app overview](docs/app-overview.png)

## Live demo

- App: https://trackpilot-ai.onrender.com

Company login (demo account):

- Username: demo
- Password: demo123456789

Drivers do not use a password. In the company area, add a driver in the Drivers panel: the app creates a personal code. Enter that code in the Driver section to try the driver view.

The app runs on free hosting (Render for the frontend and the API, Neon for the PostgreSQL database). After a period of inactivity the server goes to sleep, so the first request can take up to a minute.

## Features

Company area

- Create trips with several legs in one day (for example Brescia - Milano - Mantova - Brescia), with a planned start time
- Assign a driver and a vehicle to each trip
- Vehicles with plate and type: tractor, trailer, rigid truck (motrice) and van. An articulated truck (bilico) is a tractor plus a trailer, with two plates
- "Today" board: all trips of a day sorted by start time, with the real start time; finished trips move to the bottom. A date picker shows other days
- Weekly view with previous and next week buttons; older weeks stay available
- Assigned trips (not started yet) can be deleted; started and finished trips are kept as a record
- Drivers panel with a personal code for each driver
- Company inbox: text and voice messages from drivers, a mail icon with an unread counter and an alarm sound until the messages are opened

Driver area

- Enter with a personal code (hidden by default); the page shows the driver's name and his trips grouped by day
- Plates and a vehicle icon on each trip
- Start, arrive and finish, each with a timestamp. Starting a trip requires the phone position (see limitations)
- "Open route" opens Google Maps with the destination
- Messages with the company: quick replies (OK, late, problem), text and voice messages, a bell with an unread counter and a sound alert
- The page refreshes by itself every 30 seconds

General

- REST API built with Django REST framework
- Multilingual interface with 17 languages (Italian, English, Spanish, Romanian, Albanian, German, French, Portuguese, Indonesian, Filipino, Japanese, Russian, Chinese, Bengali, Hindi, Arabic, Punjabi) and a language selector. The choice is remembered in the browser, and Arabic is displayed right to left
- Each trip, driver and vehicle belongs to a company: users see and edit only their own data
- JWT authentication for the company area: short-lived access token (15 minutes) and refresh token (1 day), renewed automatically
- Real logout (the refresh token is blacklisted on the server) and a limit of 5 login attempts per minute
- HTTPS enforced in production: redirect to HTTPS, secure cookies and HSTS (enabled with the HTTPS_ONLY environment variable)
- Automated backend tests for trips, drivers, vehicles, messages and ownership rules, run automatically on GitHub for every push
- Driver trip codes stop working 24 hours after the trip is finished

## Getting started

    git clone https://github.com/alighabi/trackpilot-ai.git
    cd trackpilot-ai
    python -m venv venv
    .\venv\Scripts\Activate.ps1
    python -m pip install -r requirements.txt

Create a file named .env in the project folder with your own secret key:

    SECRET_KEY=your-secret-key
    DEBUG=True

Then create the database and start the server:

    python manage.py migrate
    python manage.py runserver

Then open a second terminal and start the frontend:

    cd frontend
    npm install
    npm run dev

Open http://localhost:5173 in your browser.

## Running the tests

    python manage.py test

## Environment variables

The backend reads these variables from the .env file in the project root:

- SECRET_KEY (required): Django secret key.
- DEBUG (optional): set to True for local development. If missing, it is False.
- ALLOWED_HOSTS (optional): comma-separated list of allowed host names, used in production.
- CORS_ALLOWED_ORIGINS (optional): comma-separated list of frontend URLs. Default: http://localhost:5173
- HTTPS_ONLY (optional): set to True in production to enforce HTTPS.

The frontend reads one variable:

- VITE_API_URL (optional): base URL of the API. Default: http://127.0.0.1:8000

## Known limitations and next steps

- The demo account is shared, so its data may be reset at any time.
- The free hosting plan puts the server to sleep after inactivity, so the first request can be slow.
- For now the phone position is read only when the driver starts a trip. Live tracking is planned (see below).
- This app does not replace the digital tachograph, which is required by law.
- Driver names, codes and voice messages are personal data. Voice messages in the demo are for testing only and can be deleted. Real use requires GDPR compliance and a check of labour law rules (in Italy, art. 4 of the Statuto dei lavoratori).
- Tokens are stored in the browser's localStorage. Storing them in httpOnly cookies would be safer against script injection (XSS).
- Translations were drafted with AI assistance. Italian and Arabic were checked by the author; the other languages have not been reviewed by native speakers yet.

Planned:

- Fuel log, delivery note photo, vehicle and driver documents
- Printable QR cards for drivers
- Pause button and a driving time alert
- Live GPS tracking while a trip is in progress (it stops when the driver ends the day), shown on a map with the position of all drivers
- Installable app (PWA) with push notifications
- Docker
- An AI feature to analyze trip durations and suggest improvements