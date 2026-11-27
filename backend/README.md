# MANZOOR brand backend

This Django REST Framework application powers the MANZOOR editorial website. It has no marketplace, seller, catalog, cart, checkout, or payment functionality.

## Local development

From the repository root in PowerShell:

```powershell
$env:DJANGO_DEBUG = "true"
$env:DJANGO_SECRET_KEY = "local-manzoor-development-secret"
Set-Location backend
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py createsuperuser
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

In another terminal, run the Vite website from the repository root:

```powershell
npm run dev
```

Vite proxies `/api` requests to the local Django server. The local database is SQLite at `backend/db.sqlite3`; it is ignored by Git.

## Endpoints

- `GET /api/v1/brand/` — public homepage content.
- `GET /api/v1/collections/` — published editorial collection entries.
- `POST /api/v1/inquiries/` — submit a contact inquiry. Limit: 5 requests per client IP per hour. Honeypot submissions are discarded.
- `GET /health/` — database readiness check.
- `/admin/` — staff-only editor for homepage content, collection entries, and inquiry status.

Contact submissions are stored in the database and managed through Django Admin. Email delivery is not configured; staff should review new inquiries in the admin.

## Production configuration

Set a long, unique `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=false`, `DJANGO_ALLOWED_HOSTS`, and PostgreSQL connection variables (`POSTGRES_HOST`, `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, and optionally `POSTGRES_PORT`). Configure `CSRF_TRUSTED_ORIGINS` for the HTTPS admin origin. Apply migrations with `python manage.py migrate` and create the initial admin account with `python manage.py createsuperuser`.

Serve the Vite production build from `dist/public` and route `/api/`, `/admin/`, and `/health/` to Django over HTTPS. Keep inquiry access restricted to trusted staff.
