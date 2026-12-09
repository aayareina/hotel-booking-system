from django.core.exceptions import ImproperlyConfigured

from .settings import *  # noqa: F403


if not DEBUG or not ALLOWED_HOSTS or set(ALLOWED_HOSTS) - {"localhost", "127.0.0.1", "[::1]"}:
    raise ImproperlyConfigured("Demo settings require DEBUG and explicit loopback-only ALLOWED_HOSTS.")

DEMO_DATABASE = BASE_DIR / "demo.sqlite3"
if DEMO_DATABASE.is_symlink() or (DEMO_DATABASE.exists() and DEMO_DATABASE.stat().st_nlink > 1):
    raise ImproperlyConfigured("The demo database must be a separate file, not a filesystem link.")

DATABASES = {**DATABASES, "default": {**DATABASES["default"], "NAME": DEMO_DATABASE}}
MEDIA_ROOT = BASE_DIR / "demo-media"
