"""Tests for embeddable SVG profile badge service and endpoint."""
import xml.etree.ElementTree as ET
from unittest.mock import AsyncMock, MagicMock, patch
from httpx import Response

from app.services.badge_service import render_error_badge_svg, render_profile_badge_svg


class TestBadgeService:
    def test_card_badge_is_valid_xml_and_escapes_special_chars(self):
        svg = render_profile_badge_svg(
            username="ada&bob",
            name="Ada <Lovelace>",
            role="Systems & ML",
            oss_score=91,
            consistency_score=88,
            collaboration_score=76,
            total_stars=4500,
            repo_count=18,
            followers=1200,
            top_languages=["Python", "Rust", "C++"],
            style="card",
            theme="dark",
        )
        root = ET.fromstring(svg)
        assert root.tag.endswith("svg")
        assert "Ada &lt;Lovelace&gt;" in svg
        assert "ada&amp;bob" in svg
        assert "Systems &amp; ML" in svg

    def test_pill_badge_light_theme_hides_role_when_requested(self):
        svg = render_profile_badge_svg(
            username="ada",
            name="Ada",
            role="Systems Engineer",
            oss_score=85,
            consistency_score=80,
            collaboration_score=70,
            total_stars=100,
            repo_count=5,
            followers=50,
            top_languages=["Python"],
            style="pill",
            theme="light",
            hide_role=True,
        )
        root = ET.fromstring(svg)
        assert root.tag.endswith("svg")
        assert "OSS 85/100" in svg
        assert "Systems Engineer" not in svg

    def test_error_badge_is_valid_xml_for_both_styles(self):
        for style in ("card", "pill"):
            svg = render_error_badge_svg("User <not> found", style=style, theme="dark")
            root = ET.fromstring(svg)
            assert root.tag.endswith("svg")
            assert "User &lt;not&gt; found" in svg


class TestBadgeRoute:
    def test_get_user_badge_card_and_pill(self, test_client):
        resp = test_client.get("/user/testuser/badge.svg")
        assert resp.status_code == 200
        assert resp.headers["content-type"].startswith("image/svg+xml")
        assert "max-age=1800" in resp.headers.get("cache-control", "")
        root = ET.fromstring(resp.text)
        assert root.tag.endswith("svg")
        assert "@testuser" in resp.text

        pill = test_client.get("/user/testuser/badge.svg?style=pill&theme=light&hide_role=true")
        assert pill.status_code == 200
        assert pill.headers["content-type"].startswith("image/svg+xml")
        pill_root = ET.fromstring(pill.text)
        assert pill_root.tag.endswith("svg")

    def test_get_user_badge_not_found_returns_svg(self, test_client, mock_httpx_client):
        async def not_found(url, **kwargs):
            resp = MagicMock(spec=Response)
            resp.status_code = 404
            resp.json.return_value = {"message": "Not Found"}
            resp.headers = {"X-RateLimit-Remaining": "5000"}
            return resp

        mock_httpx_client.return_value.__aenter__.return_value.get = not_found
        resp = test_client.get("/user/missing-user/badge.svg")
        assert resp.status_code == 404
        assert resp.headers["content-type"].startswith("image/svg+xml")
        root = ET.fromstring(resp.text)
        assert root.tag.endswith("svg")
        assert "not found" in resp.text.lower()

    def test_get_user_badge_uses_cache_when_present(self, test_client):
        cached_svg = '<svg xmlns="http://www.w3.org/2000/svg"><text>cached</text></svg>'
        with patch("app.routers.users.cache_get", new=AsyncMock(return_value=cached_svg)):
            resp = test_client.get("/user/testuser/badge.svg")
        assert resp.status_code == 200
        assert resp.text == cached_svg
