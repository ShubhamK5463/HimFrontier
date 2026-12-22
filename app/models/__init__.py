"""
app/models/__init__.py

Imports all ORM models so SQLAlchemy / Alembic can discover them.
CyberNews is registered here after the table migration is complete.
"""

from .contact_submission  import ContactSubmission    # noqa: F401
from .expert_voice        import ExpertVoice          # noqa: F401
from .globe_fact          import GlobeFact            # noqa: F401
from .indian_defence      import IndianDefence        # noqa: F401
from .cyber_news          import CyberNews            # noqa: F401   ← NEW
from .newsletter_subscriber import NewsletterSubscriber  # noqa: F401
from .photo_strip         import PhotoStrip           # noqa: F401
from .world_news          import WorldNews            # noqa: F401
