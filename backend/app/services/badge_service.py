"""
SVG badge renderer for embeddable GitHub profile README cards and pills.
"""
import html
from typing import Dict, List, Literal

BadgeStyle = Literal["card", "pill"]
BadgeTheme = Literal["dark", "light"]

_THEMES: Dict[str, Dict[str, str]] = {
    "dark": {
        "bg": "#0B0B10",
        "bg2": "#141422",
        "card_bg": "#181826",
        "border": "#27272A",
        "text": "#FAFAFA",
        "muted": "#A1A1AA",
        "subtle": "#71717A",
        "primary": "#7C3AED",
        "primary_soft": "#7C3AED24",
        "primary_text": "#C4B5FD",
        "accent": "#06B6D4",
        "emerald": "#10B981",
        "amber": "#F59E0B",
        "track": "#27272A",
    },
    "light": {
        "bg": "#FFFFFF",
        "bg2": "#F4F4F8",
        "card_bg": "#F8FAFC",
        "border": "#E4E4E7",
        "text": "#09090B",
        "muted": "#52525B",
        "subtle": "#71717A",
        "primary": "#6D28D9",
        "primary_soft": "#6D28D918",
        "primary_text": "#5B21B6",
        "accent": "#0891B2",
        "emerald": "#059669",
        "amber": "#D97706",
        "track": "#E4E4E7",
    },
}


def _esc(value: object) -> str:
    return html.escape(str(value), quote=True)


def _format_compact(num: int) -> str:
    if num >= 1_000_000:
        return f"{num / 1_000_000:.1f}M"
    if num >= 1_000:
        return f"{num / 1_000:.1f}k"
    return str(num)


def _render_pill_svg(
    oss_score: int,
    role: str,
    theme_key: BadgeTheme,
    hide_role: bool,
) -> str:
    t = _THEMES.get(theme_key, _THEMES["dark"])
    left_label = "DevLens AI"
    right_label = f"OSS {oss_score}/100" if hide_role or not role else f"OSS {oss_score}/100 · {role}"

    left_width = 88
    right_width = max(92, len(right_label) * 7 + 20)
    total_width = left_width + right_width

    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{total_width}" height="28" viewBox="0 0 {total_width} 28" role="img" aria-label="{_esc(left_label)}: {_esc(right_label)}">
  <defs>
    <linearGradient id="pillLeft" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#7C3AED"/>
      <stop offset="100%" stop-color="#5B21B6"/>
    </linearGradient>
    <clipPath id="pillClip">
      <rect width="{total_width}" height="28" rx="6"/>
    </clipPath>
  </defs>
  <g clip-path="url(#pillClip)" font-family="system-ui, -apple-system, Segoe UI, Roboto, sans-serif" font-size="11" font-weight="600">
    <rect width="{left_width}" height="28" fill="url(#pillLeft)"/>
    <rect x="{left_width}" width="{right_width}" height="28" fill="{t['bg2']}"/>
    <text x="{left_width / 2}" y="18" fill="#FFFFFF" text-anchor="middle">{_esc(left_label)}</text>
    <text x="{left_width + right_width / 2}" y="18" fill="{t['text']}" text-anchor="middle">{_esc(right_label)}</text>
  </g>
  <rect x="0.5" y="0.5" width="{total_width - 1}" height="27" rx="6" fill="none" stroke="{t['border']}"/>
</svg>"""


def render_profile_badge_svg(
    *,
    username: str,
    name: str,
    role: str,
    oss_score: int,
    consistency_score: int,
    collaboration_score: int,
    total_stars: int,
    repo_count: int,
    followers: int,
    top_languages: List[str],
    style: BadgeStyle = "card",
    theme: BadgeTheme = "dark",
    hide_role: bool = False,
) -> str:
    """Render an embeddable SVG profile badge in 'card' or 'pill' layout."""
    if style == "pill":
        return _render_pill_svg(oss_score, role, theme, hide_role)

    t = _THEMES.get(theme, _THEMES["dark"])
    display_name = (name or username)[:28]
    langs = top_languages[:3]

    metrics = [
        ("OSS Score", max(0, min(100, oss_score)), t["primary"]),
        ("Consistency", max(0, min(100, consistency_score)), t["accent"]),
        ("Collaboration", max(0, min(100, collaboration_score)), t["emerald"]),
    ]

    metric_blocks = []
    for idx, (label, val, color) in enumerate(metrics):
        x = 24 + idx * 148
        bar_w = int((val / 100) * 124)
        metric_blocks.append(
            f"""  <rect x="{x}" y="78" width="136" height="48" rx="10" fill="{t['card_bg']}" stroke="{t['border']}"/>
  <text x="{x + 10}" y="96" fill="{t['muted']}" font-size="10" font-weight="600">{_esc(label)}</text>
  <text x="{x + 126}" y="96" fill="{color}" font-size="12" font-weight="700" text-anchor="end">{val}</text>
  <rect x="{x + 10}" y="108" width="116" height="5" rx="2.5" fill="{t['track']}"/>
  <rect x="{x + 10}" y="108" width="{min(116, bar_w)}" height="5" rx="2.5" fill="{color}"/>"""
        )

    lang_x = 24
    lang_pills = []
    for lang in langs:
        pill_w = max(48, len(lang) * 7 + 16)
        lang_pills.append(
            f"""  <rect x="{lang_x}" y="138" width="{pill_w}" height="20" rx="6" fill="{t['primary_soft']}" stroke="{t['primary']}33"/>
  <text x="{lang_x + pill_w / 2}" y="151.5" fill="{t['primary_text']}" font-size="10" font-weight="600" text-anchor="middle">{_esc(lang)}</text>"""
        )
        lang_x += pill_w + 6

    role_svg = ""
    if not hide_role and role:
        role_w = max(90, len(role) * 6.5 + 18)
        role_x = 456 - role_w
        role_svg = f"""  <rect x="{role_x:.0f}" y="20" width="{role_w:.0f}" height="22" rx="8" fill="{t['primary_soft']}" stroke="{t['primary']}55"/>
  <text x="{role_x + role_w / 2:.1f}" y="34.5" fill="{t['primary_text']}" font-size="10" font-weight="700" text-anchor="middle">{_esc(role)}</text>"""

    stats_text = f"★ {_format_compact(total_stars)}  ·  {repo_count} repos  ·  {_format_compact(followers)} followers"

    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="480" height="172" viewBox="0 0 480 172" role="img" aria-label="DevLens AI profile badge for @{_esc(username)}">
  <defs>
    <linearGradient id="cardBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="{t['bg']}"/>
      <stop offset="100%" stop-color="{t['bg2']}"/>
    </linearGradient>
  </defs>
  <g font-family="system-ui, -apple-system, Segoe UI, Roboto, sans-serif">
    <rect x="1" y="1" width="478" height="170" rx="16" fill="url(#cardBg)" stroke="{t['border']}" stroke-width="1.5"/>
    <rect x="24" y="19" width="76" height="18" rx="6" fill="{t['primary']}"/>
    <text x="62" y="31.5" fill="#FFFFFF" font-size="9" font-weight="700" text-anchor="middle" letter-spacing="0.5">DEVLENS AI</text>
    {role_svg}
    <text x="24" y="56" fill="{t['text']}" font-size="17" font-weight="700">{_esc(display_name)}</text>
    <text x="24" y="70" fill="{t['subtle']}" font-size="11">@{_esc(username)}</text>
    {''.join(metric_blocks)}
    {''.join(lang_pills)}
    <text x="456" y="151.5" fill="{t['muted']}" font-size="10.5" font-weight="500" text-anchor="end">{_esc(stats_text)}</text>
  </g>
</svg>"""


def render_error_badge_svg(
    message: str,
    *,
    style: BadgeStyle = "card",
    theme: BadgeTheme = "dark",
) -> str:
    """Render a fallback SVG badge so README embeds never show broken image icons."""
    t = _THEMES.get(theme, _THEMES["dark"])
    if style == "pill":
        msg = message[:36]
        w = max(180, len(msg) * 7 + 96)
        return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="28" viewBox="0 0 {w} 28" role="img" aria-label="DevLens AI: {_esc(msg)}">
  <g font-family="system-ui, -apple-system, Segoe UI, Roboto, sans-serif" font-size="11" font-weight="600">
    <rect x="0.5" y="0.5" width="{w - 1}" height="27" rx="6" fill="{t['bg2']}" stroke="{t['border']}"/>
    <rect width="84" height="28" rx="6" fill="{t['primary']}"/>
    <text x="42" y="18" fill="#FFFFFF" text-anchor="middle">DevLens AI</text>
    <text x="{84 + (w - 84) / 2}" y="18" fill="{t['muted']}" text-anchor="middle">{_esc(msg)}</text>
  </g>
</svg>"""

    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="480" height="100" viewBox="0 0 480 100" role="img" aria-label="DevLens AI: {_esc(message)}">
  <g font-family="system-ui, -apple-system, Segoe UI, Roboto, sans-serif">
    <rect x="1" y="1" width="478" height="98" rx="16" fill="{t['bg']}" stroke="{t['border']}" stroke-width="1.5"/>
    <rect x="24" y="20" width="76" height="18" rx="6" fill="{t['primary']}"/>
    <text x="62" y="32.5" fill="#FFFFFF" font-size="9" font-weight="700" text-anchor="middle">DEVLENS AI</text>
    <text x="24" y="64" fill="{t['muted']}" font-size="13" font-weight="600">{_esc(message)}</text>
  </g>
</svg>"""
