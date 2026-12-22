# Track Pilot AI
[![Tests](https://github.com/alighabi/trackpilot-ai/actions/workflows/tests.yml/badge.svg)](https://github.com/alighabi/trackpilot-ai/actions/workflows/tests.yml)


Trip tracking app for drivers.

A company creates a trip and the app generates a unique code. The driver enters the code, sees the trip, and records the start, arrival and finish times. The duration is calculated automatically.

![Track Pilot AI app overview](docs/app-overview.png)

## Live demo

- App: https://trackpilot-ai.onrender.com

Company login (demo account):

- Username: demo
- Password: demo123456789

Drivers do not need to log in. Create a trip as the company, then enter its code in the Driver section to try the driver view.

The app runs on free hosting (Render for the frontend and the API, Neon for the PostgreSQL database). After a period of inactivity the server goes to sleep, so the first request can take up to a minute.

## Features

- Company view: create trips from the browser
- Unique 8-character trip code, without look-alike characters (no 0, O, 1, I, L)
- Driver view: find a trip by its code
- Status updates: start, arrive, finish, each with a timestamp
- Trip duration calculated automatically
- REST API built with Django REST framework
- Automated backend tests for the trip model and the driver API
- Live list of all trips for the company
- Colored status badges
- JWT authentication for the company area: short-lived access token (15 minutes) and refresh token (1 day), renewed automatically (the driver only needs the trip code)
- Each trip belongs to a company: users see and edit only their own trips
- Automated tests also cover trip ownership
- Real logout (the refresh token is blacklisted on the server) and a limit of 5 login attempts per minute
- Tests run automatically on GitHub for every push
- HTTPS enforced in production: redirect to HTTPS, secure cookies and HSTS (enabled with the HTTPS_ONLY environment variable)
- Multilingual interface with 16 languages (Italian, English, Spanish, Romanian, Albanian, German, French, Portuguese, Indonesian, Filipino, Japanese, Russian, Chinese, Bengali, Hindi, Arabic) and a language selector: the choice is remembered in the browser, dates follow the selected language, and Arabic uses a right-to-left layout
- Driver codes stop working 24 hours after the trip is finished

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

The frontend reads one variable:

- VITE_API_URL (optional): base URL of the API. Default: http://127.0.0.1:8000

## Known limitations and next steps

- The demo account is shared, so its data may be reset at any time.
- Drivers access a trip only through its unique code.
- The free hosting plan puts the server to sleep after inactivity, so the first request can be slow.
- Planned: an AI feature to analyze trip durations and suggest improvements.
- Tokens are stored in the browser's localStorage. Storing them in httpOnly cookies would be safer against script injection (XSS).
- Planned: Docker.
- Translations were drafted with AI assistance and have not been reviewed by native speakers yet.
- Translations were drafted with AI assistance. Italian and Arabic were checked by the author; the other languages have not been reviewed by native speakers yet.

