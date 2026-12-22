"""
Blueprint: YouTube video proxy.

Keeps the YOUTUBE_API_KEY server-side — never exposed to the browser.
GET /api/videos?source=channel|playlist&id=<ID>&max=8
"""

import logging
import os
from datetime import datetime, timezone

import requests
from flask import Blueprint, jsonify, request

logger = logging.getLogger(__name__)

from app.youtube import yt_get, uploads_playlist_id, iso_to_hms
from app.limiter import limiter

videos_bp = Blueprint("videos", __name__)


@videos_bp.route("/api/videos", methods=["GET"])
@limiter.limit("20 per minute")
def api_videos():
    """
    GET /api/videos?source=channel&id=UCxxxxxx&max=8
    GET /api/videos?source=playlist&id=PLxxxxxx&max=8

    Returns JSON array of video objects:
      { id, title, desc, thumb, duration, date, badge, view_count }
    """
    source = request.args.get("source", "channel")   # "channel" | "playlist"
    src_id = request.args.get("id", "")
    _max_raw = request.args.get("max", "")
    try:
        max_v  = min(int(_max_raw), 25)
    except (ValueError, TypeError):
        max_v  = 8

    if not src_id:
        return jsonify({"error": "Missing ?id= parameter"}), 400

    if not os.environ.get("YOUTUBE_API_KEY"):
        return jsonify({"error": "YOUTUBE_API_KEY not configured on server"}), 500

    try:
        playlist_id = src_id if source == "playlist" else uploads_playlist_id(src_id)
        if not playlist_id:
            return jsonify({"error": "Channel not found or has no uploads"}), 404

        items_data = yt_get("/playlistItems", {
            "part":       "snippet",
            "maxResults": max_v,
            "playlistId": playlist_id,
        })
        video_ids = [
            it["snippet"]["resourceId"]["videoId"]
            for it in items_data.get("items", [])
        ]
        if not video_ids:
            return jsonify([])

        vdata = yt_get("/videos", {
            "part": "contentDetails,snippet,statistics",
            "id":   ",".join(video_ids),
        })

        videos = []
        for v in vdata.get("items", []):
            snip  = v["snippet"]
            stats = v.get("statistics", {})
            tags  = snip.get("tags") or []
            pub   = snip.get("publishedAt", "")

            try:
                d = datetime.fromisoformat(pub.replace("Z", "+00:00"))
                date_str = d.strftime("%B %Y")
            except Exception:
                date_str = ""

            videos.append({
                "id":         v["id"],
                "title":      snip.get("title", ""),
                "desc":       snip.get("description", ""),
                "thumb":      f"https://img.youtube.com/vi/{v['id']}/mqdefault.jpg",
                "duration":   iso_to_hms(v["contentDetails"].get("duration", "")),
                "date":       date_str,
                "badge":      tags[0] if tags else "Video",
                "view_count": int(stats.get("viewCount", 0)),
            })

        return jsonify(videos)

    except requests.HTTPError as e:
        return jsonify({"error": f"YouTube API error: {e.response.status_code}"}), 502
    except Exception as e:
        logger.error("Video API error: %s", e)
        return jsonify({"error": "Failed to fetch videos. Please try again."}), 500
