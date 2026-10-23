# Availability page

This static page is the Calendar navigation tab on the personal site. It shows a password-gated, English, week-view free/busy calendar. No event data, credentials or tokens are committed here.

The API is hosted separately because GitHub Pages cannot authenticate users or store private data. Only authenticated users can retrieve availability. Guest accounts are created by the administrator; there is no public registration. The Mac companion reads EventKit locally and uploads sanitized, merged time intervals; no event title, location, attendee, description or meeting URL is included.

The local preview exception is limited to hostname `127.0.0.1` and port `8794`. It does not bypass API authentication on the production site. Do not add analytics or third-party scripts to the authenticated calendar page.
