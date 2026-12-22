"""
app/services/
─────────────
Service layer — all DB reads, writes, and business rules live here.
Blueprints import from this package; they never touch db.session directly.

Modules
-------
  indian_defence  — army / navy / airforce / drdo public + admin
  cyber           — cyber public + admin  (subset of indian_defence table)
  world_news      — world news public + admin
  top_news        — home-page hero + grid aggregation
  search          — autocomplete + full search
  contact         — contact-form save + admin CRUD
  newsletter      — subscriber deduplication + Mailchimp sync
  photo_strip     — photo strip CRUD
  globe_facts     — globe fact CRUD
  expert_voices   — expert voice CRUD
"""
