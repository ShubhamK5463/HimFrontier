"""
YouTube Data API v3 utility helpers.
"""

import os
import re
import requests

YT_BASE = "https://www.googleapis.com/youtube/v3"


def yt_get(path, params):
    """Make a YouTube Data API v3 GET request, injecting the API key."""
    params["key"] = os.environ.get("YOUTUBE_API_KEY", "")
    r = requests.get(YT_BASE + path, params=params, timeout=8)
    r.raise_for_status()
    return r.json()


def uploads_playlist_id(channel_id):
    """Return the uploads-playlist ID for a given channel ID."""
    data = yt_get("/channels", {
        "part": "contentDetails",
        "id":   channel_id,
    })
    items = data.get("items", [])
    if not items:
        return None
    return items[0]["contentDetails"]["relatedPlaylists"]["uploads"]


def iso_to_hms(iso):
    """Convert ISO 8601 duration to human-readable string.

    Examples: PT1H2M3S → '1:02:03' | PT14M22S → '14:22'
    """
    m = re.match(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", iso or "")
    if not m:
        return ""
    h, mn, s = (int(m.group(i) or 0) for i in (1, 2, 3))
    ss = f"{s:02d}"
    mm = f"{mn:02d}" if h else str(mn)
    return f"{h}:{mm}:{ss}" if h else f"{mm}:{ss}"
