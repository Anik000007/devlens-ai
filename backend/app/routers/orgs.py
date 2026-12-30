import asyncio
from fastapi import APIRouter, HTTPException
from app.services.github_service import (
    fetch_org,
    fetch_org_repos,
    fetch_repo_contributors,
    calculate_language_stats,
    calculate_quality_score,
    calculate_consistency_score,
    calculate_collaboration_score,
)

router = APIRouter()


@router.get("/{orgname}/analytics")
async def get_org_analytics(orgname: str):
    """Get comprehensive analytics, health scores, and top maintainers for a GitHub organization."""
    org = await fetch_org(orgname)
    if not org:
        raise HTTPException(status_code=404, detail=f"GitHub organization '{orgname}' not found")

    repos = await fetch_org_repos(orgname, per_page=50)
    langs = calculate_language_stats(repos)
    total_stars = sum(r.get("stargazers_count", 0) for r in repos)
    total_forks = sum(r.get("forks_count", 0) for r in repos)

    sorted_repos = sorted(repos, key=lambda r: r.get("stargazers_count", 0), reverse=True)
    top_repos_raw = sorted_repos[:8]

    # Fetch contributors across top 3 repos in parallel to estimate maintainer concentration / bus factor
    contrib_lists = await asyncio.gather(
        *(fetch_repo_contributors(org["login"], r["name"], per_page=10) for r in top_repos_raw[:3])
    )

    contributor_totals: dict[str, dict] = {}
    for contribs in contrib_lists:
        for c in contribs:
            login = c.get("login")
            if not login or c.get("type") == "Bot":
                continue
            entry = contributor_totals.setdefault(
                login,
                {
                    "username": login,
                    "avatar": c.get("avatar_url", ""),
                    "html_url": c.get("html_url", f"https://github.com/{login}"),
                    "contributions": 0,
                },
            )
            entry["contributions"] += c.get("contributions", 0)

    top_contributors = sorted(
        contributor_totals.values(),
        key=lambda c: c["contributions"],
        reverse=True,
    )[:8]

    total_contribs = sum(c["contributions"] for c in contributor_totals.values())
    top_share = (
        round((top_contributors[0]["contributions"] / total_contribs) * 100)
        if top_contributors and total_contribs > 0
        else 0
    )
    bus_factor = 1
    if total_contribs > 0:
        acc = 0
        bus_factor = 0
        for c in top_contributors:
            acc += c["contributions"]
            bus_factor += 1
            if acc / total_contribs >= 0.5:
                break

    consistency = calculate_consistency_score(repos)
    collaboration = calculate_collaboration_score(repos)
    avg_repo_quality = (
        round(sum(calculate_quality_score(r) for r in top_repos_raw) / len(top_repos_raw))
        if top_repos_raw
        else 0
    )
    health_score = round((consistency * 0.35) + (collaboration * 0.25) + (avg_repo_quality * 0.4))

    return {
        "orgname": org["login"],
        "name": org.get("name") or org["login"],
        "avatar": org.get("avatar_url", ""),
        "description": org.get("description") or "",
        "location": org.get("location") or "",
        "blog": org.get("blog") or "",
        "html_url": org.get("html_url", f"https://github.com/{org['login']}"),
        "public_repos": org.get("public_repos", len(repos)),
        "followers": org.get("followers", 0),
        "total_stars": total_stars,
        "total_forks": total_forks,
        "language_stats": langs,
        "top_languages": [l["name"] for l in langs[:5]],
        "consistency_score": consistency,
        "collaboration_score": collaboration,
        "avg_repo_quality": avg_repo_quality,
        "health_score": health_score,
        "bus_factor": bus_factor if top_contributors else 0,
        "top_contributor_share": top_share,
        "top_contributors": top_contributors,
        "top_repos": [
            {
                "name": r["name"],
                "description": r.get("description") or "",
                "stars": r.get("stargazers_count", 0),
                "forks": r.get("forks_count", 0),
                "language": r.get("language") or "Unknown",
                "html_url": r.get("html_url", ""),
                "score": calculate_quality_score(r),
            }
            for r in top_repos_raw
        ],
    }
