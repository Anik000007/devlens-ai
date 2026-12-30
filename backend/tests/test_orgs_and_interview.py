"""Tests for organization analytics and AI interview questions endpoints."""
from unittest.mock import AsyncMock, patch


class TestInterviewQuestionsRoute:
    def test_interview_questions_template_fallback(self, test_client):
        resp = test_client.post(
            "/ai/interview-questions",
            json={
                "username": "testuser",
                "name": "Test User",
                "bio": "Backend & cloud engineer",
                "top_languages": ["Python", "Go"],
                "total_stars": 3300,
                "repos": 12,
                "notes": "Focus on distributed systems",
            },
        )
        assert resp.status_code == 200
        data = resp.json()
        assert "role" in data
        assert len(data["focus_areas"]) >= 1
        assert len(data["questions"]) == 4
        assert all(
            "category" in q and "question" in q and "what_to_look_for" in q
            for q in data["questions"]
        )


class TestOrgAnalyticsRoute:
    def test_org_analytics_success(self, test_client):
        mock_org = {
            "login": "acme-org",
            "name": "Acme Corp",
            "avatar_url": "https://example.com/org.png",
            "description": "Open source tools",
            "location": "San Francisco",
            "blog": "https://acme.dev",
            "html_url": "https://github.com/acme-org",
            "public_repos": 2,
            "followers": 420,
        }
        mock_repos = [
            {
                "name": "core",
                "description": "Core SDK",
                "stargazers_count": 1200,
                "forks_count": 200,
                "language": "TypeScript",
                "html_url": "https://github.com/acme-org/core",
                "updated_at": "2026-12-01T00:00:00Z",
                "license": {"spdx_id": "MIT"},
                "topics": ["sdk", "typescript"],
                "has_issues": True,
                "has_projects": True,
            },
            {
                "name": "cli",
                "description": "CLI tool",
                "stargazers_count": 300,
                "forks_count": 40,
                "language": "Go",
                "html_url": "https://github.com/acme-org/cli",
                "updated_at": "2026-11-15T00:00:00Z",
                "license": {"spdx_id": "Apache-2.0"},
                "topics": ["cli"],
                "has_issues": True,
                "has_projects": False,
            },
        ]
        mock_contribs = [
            {"login": "alice", "avatar_url": "https://example.com/a.png", "contributions": 120, "type": "User"},
            {"login": "bob", "avatar_url": "https://example.com/b.png", "contributions": 80, "type": "User"},
            {"login": "dependabot[bot]", "avatar_url": "", "contributions": 50, "type": "Bot"},
        ]

        with (
            patch("app.routers.orgs.fetch_org", new=AsyncMock(return_value=mock_org)),
            patch("app.routers.orgs.fetch_org_repos", new=AsyncMock(return_value=mock_repos)),
            patch("app.routers.orgs.fetch_repo_contributors", new=AsyncMock(return_value=mock_contribs)),
        ):
            resp = test_client.get("/org/acme-org/analytics")

        assert resp.status_code == 200
        data = resp.json()
        assert data["orgname"] == "acme-org"
        assert data["total_stars"] == 1500
        assert data["total_forks"] == 240
        assert data["bus_factor"] == 1
        assert len(data["top_contributors"]) == 2  # bot filtered out
        assert len(data["top_repos"]) == 2
        assert 0 <= data["health_score"] <= 100

    def test_org_analytics_not_found(self, test_client):
        with patch("app.routers.orgs.fetch_org", new=AsyncMock(return_value=None)):
            resp = test_client.get("/org/missing-org/analytics")
        assert resp.status_code == 404
