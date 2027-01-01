"use client"
import { useState, useEffect, use } from "react"
import Link from "next/link"
import Image from "next/image"
import { motion } from "framer-motion"
import { Navbar } from "@/components/navbar"
import { Sidebar } from "@/components/sidebar"
import { StatCard } from "@/components/stat-card"
import { LanguageBar } from "@/components/language-bar"
import { fetchOrgAnalytics, ApiError, type OrgAnalytics } from "@/lib/api"
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts"
import { buttonVariants } from "@/components/ui/button"
import {
  Building2, Users, Star, GitFork, ShieldCheck, MapPin, Link as LinkIcon,
  GitBranch, Code2, AlertCircle, Loader2, Activity,
} from "lucide-react"
import { cn } from "@/lib/utils"

const COLORS = ["#7C3AED", "#06B6D4", "#F59E0B", "#EC4899", "#10B981"]

export default function OrgAnalyticsPage({ params }: { params: Promise<{ orgname: string }> }) {
  const { orgname } = use(params)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [data, setData] = useState<OrgAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [errorStatus, setErrorStatus] = useState<number | null>(null)

  useEffect(() => {
    if (!orgname) return
    let cancelled = false

    async function load() {
      setLoading(true)
      setError("")
      setErrorStatus(null)
      try {
        const res = await fetchOrgAnalytics(orgname)
        if (!cancelled) setData(res)
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load organization analytics")
          setErrorStatus(err instanceof ApiError ? err.status : null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => { cancelled = true }
  }, [orgname])

  if (error) {
    const isRateLimit = errorStatus === 429
    const isNotFound = errorStatus === 404
    return (
      <div className="min-h-screen bg-background flex">
        <Sidebar open={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} />
        <div className={cn("flex-1 flex flex-col transition-all duration-300", sidebarOpen ? "lg:pl-[220px]" : "lg:pl-16")}>
          <Navbar showSidebarToggle onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />
          <main className="flex-1 pt-20 pb-8 flex items-center justify-center">
            <div className="text-center space-y-4 max-w-md mx-auto px-4">
              <div className={cn("w-16 h-16 rounded-2xl flex items-center justify-center mx-auto", isRateLimit ? "bg-amber-500/10" : "bg-red-500/10")}>
                <AlertCircle className={cn("w-8 h-8", isRateLimit ? "text-amber-400" : "text-red-400")} />
              </div>
              <h2 className="text-xl font-bold font-heading">
                {isRateLimit ? "GitHub rate limit reached" : isNotFound ? "Organization not found" : "Something went wrong"}
              </h2>
              <p className="text-muted-foreground text-sm">{error}</p>
              <Link href="/org" className={cn(buttonVariants({ variant: "outline" }), "rounded-xl")}>
                ← Back to Organizations
              </Link>
            </div>
          </main>
        </div>
      </div>
    )
  }

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-background flex">
        <Sidebar open={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} />
        <div className={cn("flex-1 flex flex-col transition-all duration-300", sidebarOpen ? "lg:pl-[220px]" : "lg:pl-16")}>
          <Navbar showSidebarToggle onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />
          <main className="flex-1 pt-20 pb-8 flex items-center justify-center">
            <div className="text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
                <Loader2 className="w-6 h-6 text-primary animate-spin" />
              </div>
              <p className="text-sm text-muted-foreground">Analyzing @{orgname}...</p>
            </div>
          </main>
        </div>
      </div>
    )
  }

  const maxContribs = data.top_contributors[0]?.contributions || 1

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar open={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} />

      <div className={cn("flex-1 flex flex-col transition-all duration-300", sidebarOpen ? "lg:pl-[220px]" : "lg:pl-16")}>
        <Navbar showSidebarToggle onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />

        <main className="flex-1 pt-20 pb-10">
          {/* Org Header */}
          <div className="relative overflow-hidden border-b border-border/50 mb-8">
            <div className="absolute inset-0 bg-gradient-to-r from-primary/8 via-transparent to-accent/6 pointer-events-none" />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-8">
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row items-start sm:items-end gap-6">
                <div className="relative">
                  <Image src={data.avatar} alt={data.name} width={96} height={96} unoptimized className="w-24 h-24 rounded-2xl ring-4 ring-primary/20 object-cover bg-card" />
                  <span className="absolute -bottom-2 -right-2 px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-gradient-to-r from-primary to-accent text-white shadow-lg">
                    {data.health_score}/100
                  </span>
                </div>
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-2xl sm:text-3xl font-bold font-heading">{data.name}</h1>
                    <span className="px-2.5 py-1 rounded-xl bg-primary/10 text-primary text-xs font-semibold border border-primary/15 flex items-center gap-1">
                      <Building2 className="w-3 h-3" /> Organization
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">@{data.orgname}</p>
                  {data.description && <p className="text-sm text-muted-foreground/80 max-w-2xl">{data.description}</p>}
                  <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                    {data.location && <span className="flex items-center gap-1.5"><MapPin className="w-3 h-3" />{data.location}</span>}
                    {data.blog && <span className="flex items-center gap-1.5"><LinkIcon className="w-3 h-3" />{data.blog.replace(/^https?:\/\//, "")}</span>}
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <a href={data.html_url} target="_blank" rel="noopener noreferrer"
                    className={cn(buttonVariants({ variant: "outline", size: "sm" }), "rounded-xl")}>
                    <GitBranch className="w-4 h-4 mr-2" /> View on GitHub
                  </a>
                </div>
              </motion.div>
            </div>
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            {/* Stat cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <StatCard icon={<Code2 className="w-5 h-5" />} label="Public Repos" value={data.public_repos} delay={0} />
              <StatCard icon={<Star className="w-5 h-5" />} label="Total Stars" value={data.total_stars} accent delay={0.05} />
              <StatCard icon={<GitFork className="w-5 h-5" />} label="Total Forks" value={data.total_forks} delay={0.1} />
              <StatCard icon={<ShieldCheck className="w-5 h-5" />} label="Bus Factor (50%)" value={`${data.bus_factor} devs`} accent delay={0.15} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left 2 cols: Top Repositories + Contributors */}
              <div className="lg:col-span-2 space-y-6">
                <div className="rounded-2xl border border-border/50 bg-card p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-semibold flex items-center gap-2 font-heading">
                      <Users className="w-4 h-4 text-primary" /> Top Maintainers & Contributors
                    </h2>
                    {data.top_contributor_share > 0 && (
                      <span className="text-xs text-muted-foreground">
                        Top contributor share: <strong className="text-foreground">{data.top_contributor_share}%</strong>
                      </span>
                    )}
                  </div>
                  {data.top_contributors.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No contributor breakdown available.</p>
                  ) : (
                    <div className="space-y-3">
                      {data.top_contributors.map((c) => (
                        <Link
                          key={c.username}
                          href={`/profile/${encodeURIComponent(c.username)}`}
                          className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-secondary/40 transition-colors group"
                        >
                          <Image src={c.avatar} alt={c.username} width={32} height={32} unoptimized className="w-8 h-8 rounded-lg object-cover shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between text-xs mb-1">
                              <span className="font-medium group-hover:text-primary transition-colors truncate">@{c.username}</span>
                              <span className="text-muted-foreground tabular-nums">{c.contributions.toLocaleString()} commits</span>
                            </div>
                            <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
                                style={{ width: `${Math.max(6, Math.round((c.contributions / maxContribs) * 100))}%` }}
                              />
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-border/50 bg-card p-5">
                  <h2 className="font-semibold flex items-center gap-2 mb-4 font-heading">
                    <Code2 className="w-4 h-4 text-primary" /> Top Repositories
                  </h2>
                  <div className="space-y-3">
                    {data.top_repos.map((repo) => (
                      <Link
                        key={repo.name}
                        href={`/repo/${encodeURIComponent(data.orgname)}/${encodeURIComponent(repo.name)}`}
                        className="flex items-center justify-between p-3.5 rounded-xl bg-secondary/30 hover:bg-secondary/50 border border-transparent hover:border-primary/15 transition-all group"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-primary group-hover:underline truncate">{repo.name}</p>
                          <p className="text-xs text-muted-foreground truncate">{repo.description}</p>
                          <div className="flex items-center gap-3 mt-1.5 text-[10px] text-muted-foreground">
                            <span className="flex items-center gap-0.5"><Star className="w-2.5 h-2.5" />{repo.stars.toLocaleString()}</span>
                            <span className="flex items-center gap-0.5"><GitFork className="w-2.5 h-2.5" />{repo.forks.toLocaleString()}</span>
                            <span>{repo.language}</span>
                          </div>
                        </div>
                        <div className="ml-3 shrink-0 text-right">
                          <div className="text-sm font-bold font-heading" style={{ color: repo.score >= 85 ? "#10B981" : repo.score >= 65 ? "#7C3AED" : "#F59E0B" }}>
                            {repo.score}
                          </div>
                          <div className="text-[9px] text-muted-foreground">Quality</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right col: Languages + Org Health */}
              <div className="space-y-6">
                {data.language_stats.length > 0 && (
                  <div className="rounded-2xl border border-border/50 bg-card p-5">
                    <h2 className="font-semibold flex items-center gap-2 mb-4 font-heading">
                      <Activity className="w-4 h-4 text-primary" /> Stack Breakdown
                    </h2>
                    <ResponsiveContainer width="100%" height={160}>
                      <PieChart>
                        <Pie data={data.language_stats} cx="50%" cy="50%" innerRadius={42} outerRadius={68} dataKey="percentage" nameKey="name" paddingAngle={2}>
                          {data.language_stats.map((lang, i) => (
                            <Cell key={lang.name} fill={lang.color || COLORS[i % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ background: "#0F0F12", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "12px", fontSize: "12px" }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <LanguageBar languages={data.language_stats} compact />
                  </div>
                )}

                <div className="rounded-2xl border border-border/50 bg-card p-5 space-y-4">
                  <h2 className="font-semibold flex items-center gap-2 font-heading">
                    <ShieldCheck className="w-4 h-4 text-primary" /> Organization Health
                  </h2>
                  {[
                    { label: "Overall Health", value: data.health_score, color: "#10B981" },
                    { label: "Avg Repo Quality", value: data.avg_repo_quality, color: "#7C3AED" },
                    { label: "Activity Consistency", value: data.consistency_score, color: "#06B6D4" },
                    { label: "Collaboration", value: data.collaboration_score, color: "#F59E0B" },
                  ].map(({ label, value, color }) => (
                    <div key={label}>
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-muted-foreground">{label}</span>
                        <span className="font-bold font-heading" style={{ color }}>{value}/100</span>
                      </div>
                      <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${value}%`, backgroundColor: color }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
