import { describe, it, expect } from "vitest"
import { buildDeveloperReportMarkdown, buildComparisonCardSvg } from "@/lib/exports"
import type { AISummary, DeveloperCompare, UserAnalytics } from "@/lib/api"

const sampleAnalytics: UserAnalytics = {
  username: "ada",
  name: "Ada Lovelace",
  avatar: "https://example.com/ada.png",
  bio: "Mathematician & programmer",
  location: "London",
  company: "Analytical Engine",
  blog: "https://ada.dev",
  followers: 1200,
  following: 10,
  total_stars: 4500,
  total_forks: 300,
  repo_count: 18,
  language_stats: [{ name: "Python", percentage: 70, color: "#3572A5" }],
  top_languages: ["Python", "Rust"],
  commit_history: [{ month: "Jan", commits: 42 }],
  consistency_score: 88,
  collaboration_score: 76,
  open_source_score: 91,
  created_at: "2020-01-01T00:00:00Z",
  html_url: "https://github.com/ada",
  top_repos: [
    {
      name: "engine",
      description: "Symbolic computing",
      stars: 2400,
      forks: 150,
      language: "Python",
      html_url: "https://github.com/ada/engine",
      score: 94,
    },
  ],
}

const sampleAi: AISummary = {
  summary: "Pioneer of algorithmic systems.",
  role_prediction: "Systems Architect",
  strengths: ["Algorithm design", "Python"],
  skills: [{ skill: "Systems", value: 95 }],
}

describe("exports helpers", () => {
  it("buildDeveloperReportMarkdown includes profile, AI summary, resume bullets, and repos", () => {
    const md = buildDeveloperReportMarkdown(sampleAnalytics, sampleAi, [
      "Designed core computation engine with 2,400 stars",
    ])
    expect(md).toContain("# DevLens AI Report — Ada Lovelace (@ada)")
    expect(md).toContain("**Predicted Role:** Systems Architect")
    expect(md).toContain("Pioneer of algorithmic systems.")
    expect(md).toContain("Designed core computation engine with 2,400 stars")
    expect(md).toContain("[engine](https://github.com/ada/engine)")
  })

  it("buildComparisonCardSvg renders valid SVG and escapes XML entities", () => {
    const devA: DeveloperCompare = {
      username: "alice",
      name: "Alice <Admin> & Co",
      avatar: "",
      bio: "",
      followers: 500,
      repos: 20,
      total_stars: 1500,
      total_forks: 120,
      languages: [],
      top_language_names: ["TypeScript", "Go"],
      consistency_score: 80,
      collaboration_score: 70,
      open_source_score: 85,
      commit_history: [],
      skills: [],
    }
    const devB: DeveloperCompare = {
      ...devA,
      username: "bob",
      name: "Bob",
      total_stars: 900,
      top_language_names: ["Python"],
    }

    const svg = buildComparisonCardSvg(devA, devB)
    expect(svg.startsWith("<svg ")).toBe(true)
    expect(svg.endsWith("</svg>")).toBe(true)
    expect(svg).toContain("Alice &lt;Admin&gt; &amp; Co")
    expect(svg).toContain("@bob")
  })
})
