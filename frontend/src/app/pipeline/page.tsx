"use client"
import { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import Image from "next/image"
import { motion, AnimatePresence, Reorder } from "framer-motion"
import { Navbar } from "@/components/navbar"
import { Sidebar } from "@/components/sidebar"
import { EmptyState } from "@/components/empty-state"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Search, Users, Trash2, ExternalLink, ChevronLeft, ChevronRight,
  X, Loader2, Star, GitFork, Briefcase, Download, MessageSquare, Sparkles, Copy, Check,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  usePipelineStore,
  PIPELINE_STAGES,
  type PipelineStage,
  type PipelineCandidate,
} from "@/lib/pipeline-store"
import { searchUsers, fetchInterviewQuestions, type ExploreDeveloper, type InterviewQuestionsResponse } from "@/lib/api"

export default function PipelinePage() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const candidates = usePipelineStore((s) => s.candidates)
  const addCandidate = usePipelineStore((s) => s.addCandidate)
  const removeCandidate = usePipelineStore((s) => s.removeCandidate)
  const moveCandidate = usePipelineStore((s) => s.moveCandidate)
  const updateCandidateMeta = usePipelineStore((s) => s.updateCandidateMeta)
  const reorderInStage = usePipelineStore((s) => s.reorderInStage)
  const clearAll = usePipelineStore((s) => s.clearAll)

  // Interview prep modal state
  const [prepCandidate, setPrepCandidate] = useState<PipelineCandidate | null>(null)
  const [prepLoading, setPrepLoading] = useState(false)
  const [prepData, setPrepData] = useState<InterviewQuestionsResponse | null>(null)
  const [prepError, setPrepError] = useState("")
  const [copiedPrep, setCopiedPrep] = useState(false)

  const openInterviewPrep = async (candidate: PipelineCandidate) => {
    setPrepCandidate(candidate)
    setPrepData(null)
    setPrepError("")
    setPrepLoading(true)
    setCopiedPrep(false)
    try {
      const res = await fetchInterviewQuestions({
        username: candidate.username,
        name: candidate.name,
        bio: candidate.bio,
        top_languages: candidate.topLanguages,
        total_stars: candidate.stars,
        repos: candidate.repos,
        notes: candidate.notes || "",
      })
      setPrepData(res)
    } catch (err) {
      setPrepError(err instanceof Error ? err.message : "Failed to generate interview questions")
    } finally {
      setPrepLoading(false)
    }
  }

  const exportCsv = () => {
    const esc = (v: string | number) => `"${String(v ?? "").replace(/"/g, '""')}"`
    const header = ["Username", "Name", "Stage", "Score", "Stars", "Repos", "Followers", "Languages", "Rating", "Tags", "Notes"]
    const rows = candidates.map((c) => [
      esc(c.username),
      esc(c.name),
      esc(c.stage),
      c.score,
      c.stars,
      c.repos,
      c.followers,
      esc(c.topLanguages.join("; ")),
      c.rating ?? "",
      esc((c.tags || []).join("; ")),
      esc(c.notes || ""),
    ].join(","))
    const blob = new Blob([[header.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "devlens-pipeline.csv"
    a.click()
    URL.revokeObjectURL(url)
  }

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(candidates, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "devlens-pipeline.json"
    a.click()
    URL.revokeObjectURL(url)
  }

  // Filters
  const [filterText, setFilterText] = useState("")
  const [minStars, setMinStars] = useState(0)
  const [minScore, setMinScore] = useState(0)

  // Sourcing search
  const [sourceQuery, setSourceQuery] = useState("")
  const [sourceResults, setSourceResults] = useState<ExploreDeveloper[]>([])
  const [sourcing, setSourcing] = useState(false)
  const [sourceError, setSourceError] = useState("")

  // Debounced search
  useEffect(() => {
    if (!sourceQuery || sourceQuery.length < 2) {
      return
    }
    let cancelled = false
    const t = setTimeout(async () => {
      try {
        setSourcing(true)
        setSourceError("")
        const res = await searchUsers(sourceQuery.trim())
        if (!cancelled) setSourceResults(res.developers || [])
      } catch (err) {
        if (!cancelled) setSourceError(err instanceof Error ? err.message : "Search failed")
      } finally {
        if (!cancelled) setSourcing(false)
      }
    }, 500)
    return () => {
      cancelled = true
      clearTimeout(t)
    }
  }, [sourceQuery])

  const visibleSourceResults = sourceQuery.length >= 2 ? sourceResults : []
  const visibleSourceError = sourceQuery.length >= 2 ? sourceError : ""

  const usernamesInPipeline = useMemo(
    () => new Set(candidates.map((c) => c.username.toLowerCase())),
    [candidates]
  )

  const handleAddFromSource = (dev: ExploreDeveloper) => {
    addCandidate({
      id: dev.id || dev.username,
      username: dev.username,
      name: dev.name,
      avatar: dev.avatar,
      bio: dev.bio,
      topLanguages: dev.topLanguages,
      stars: dev.stars,
      followers: dev.followers,
      repos: dev.repos,
      score: dev.score,
    })
  }

  // Apply filters
  const filteredCandidates = useMemo(() => {
    const q = filterText.toLowerCase().trim()
    return candidates.filter((c) => {
      const searchable = `${c.name} ${c.username} ${c.bio} ${c.notes || ""} ${(c.tags || []).join(" ")}`.toLowerCase()
      if (q && !searchable.includes(q)) return false
      if (c.stars < minStars) return false
      if (c.score < minScore) return false
      return true
    })
  }, [candidates, filterText, minStars, minScore])

  const byStage = useMemo(() => {
    const map: Record<PipelineStage, PipelineCandidate[]> = {
      sourced: [],
      review: [],
      interviewing: [],
      shortlisted: [],
    }
    for (const c of filteredCandidates) map[c.stage].push(c)
    return map
  }, [filteredCandidates])

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar open={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} />

      <div className={cn("flex-1 flex flex-col transition-all duration-300", sidebarOpen ? "lg:pl-[220px]" : "lg:pl-16")}>
        <Navbar showSidebarToggle onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />

        <main className="flex-1 pt-20 pb-8 px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 flex items-start justify-between gap-4 flex-wrap"
          >
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Briefcase className="w-5 h-5 text-primary" />
                <h1 className="text-2xl font-bold font-heading">Recruiter Pipeline</h1>
                <Badge className="bg-primary/10 text-primary border-primary/20 ml-1">
                  {candidates.length}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                Source, track, and shortlist candidates. Data persists in your browser.
              </p>
            </div>
            {candidates.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" onClick={exportCsv} className="rounded-xl text-xs">
                  <Download className="w-3.5 h-3.5 mr-1.5" /> Export CSV
                </Button>
                <Button variant="outline" onClick={exportJson} className="rounded-xl text-xs">
                  <Download className="w-3.5 h-3.5 mr-1.5" /> Export JSON
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    if (confirm(`Clear all ${candidates.length} candidates?`)) clearAll()
                  }}
                  className="rounded-xl text-xs"
                >
                  <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Clear all
                </Button>
              </div>
            )}
          </motion.div>

          {/* Sourcing strip */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="mb-6 rounded-2xl border border-border bg-card p-4"
          >
            <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
              Source new candidates
            </p>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                value={sourceQuery}
                onChange={(e) => {
                  const val = e.target.value
                  setSourceQuery(val)
                  if (val.length < 2) {
                    setSourceResults([])
                    setSourceError("")
                  }
                }}
                placeholder="Search GitHub users to add..."
                className="pl-9 h-11 rounded-xl bg-secondary/40 border-border/60"
              />
              {sourceQuery && (
                <button
                  onClick={() => {
                    setSourceQuery("")
                    setSourceResults([])
                    setSourceError("")
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {sourcing && (
              <div className="flex items-center gap-2 mt-3 text-xs text-muted-foreground">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Searching...
              </div>
            )}
            {visibleSourceError && (
              <p className="mt-3 text-xs text-red-400">{visibleSourceError}</p>
            )}
            {visibleSourceResults.length > 0 && (
              <ul className="mt-3 space-y-1.5 max-h-72 overflow-y-auto">
                {visibleSourceResults.map((dev) => {
                  const already = usernamesInPipeline.has(dev.username.toLowerCase())
                  return (
                    <li
                      key={dev.id || dev.username}
                      className="flex items-center gap-3 p-2 rounded-xl hover:bg-secondary/30 transition-colors"
                    >
                      <Image
                        src={dev.avatar}
                        alt={dev.username}
                        width={32}
                        height={32}
                        unoptimized
                        className="w-8 h-8 rounded-lg object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {dev.name || dev.username}
                          <span className="text-muted-foreground text-xs ml-1.5">@{dev.username}</span>
                        </p>
                        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                          <span className="flex items-center gap-0.5">
                            <Star className="w-2.5 h-2.5" /> {dev.stars.toLocaleString()}
                          </span>
                          <span>{dev.topLanguages.slice(0, 2).join(", ") || "—"}</span>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant={already ? "ghost" : "outline"}
                        disabled={already}
                        onClick={() => handleAddFromSource(dev)}
                        className="rounded-lg text-xs"
                      >
                        {already ? "✓ Added" : "+ Add"}
                      </Button>
                    </li>
                  )
                })}
              </ul>
            )}
          </motion.div>

          {/* Filters */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-6 flex flex-wrap items-center gap-3"
          >
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter by name or bio..."
                className="pl-9 h-10 rounded-xl bg-card border-border/60"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="uppercase tracking-wider">Min ⭐</span>
              <input
                type="number"
                min={0}
                value={minStars}
                onChange={(e) => setMinStars(Number(e.target.value) || 0)}
                className="w-20 h-9 px-2 rounded-lg bg-card border border-border/60 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </label>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="uppercase tracking-wider">Min score</span>
              <input
                type="number"
                min={0}
                max={100}
                value={minScore}
                onChange={(e) => setMinScore(Number(e.target.value) || 0)}
                className="w-20 h-9 px-2 rounded-lg bg-card border border-border/60 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </label>
            {(filterText || minStars > 0 || minScore > 0) && (
              <button
                onClick={() => {
                  setFilterText("")
                  setMinStars(0)
                  setMinScore(0)
                }}
                className="text-xs text-primary hover:underline"
              >
                Reset filters
              </button>
            )}
          </motion.div>

          {/* Kanban */}
          {candidates.length === 0 ? (
            <EmptyState
              icon={<Users className="w-7 h-7 text-muted-foreground" />}
              title="No candidates yet"
              description="Use the search above to find developers and bookmark them into your pipeline."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {PIPELINE_STAGES.map(({ id: stageId, label }, stageIdx) => {
                const items = byStage[stageId]
                return (
                  <motion.div
                    key={stageId}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 + stageIdx * 0.05 }}
                    className="rounded-2xl border border-border bg-card/40 p-3 flex flex-col min-h-[200px]"
                  >
                    <div className="flex items-center justify-between mb-3 px-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
                        {label}
                      </p>
                      <Badge variant="secondary" className="text-[10px]">
                        {items.length}
                      </Badge>
                    </div>
                    {items.length === 0 ? (
                      <div className="text-xs text-muted-foreground/60 text-center py-6">
                        Empty
                      </div>
                    ) : (
                      <Reorder.Group
                        axis="y"
                        values={items.map((c) => c.id)}
                        onReorder={(ids) => reorderInStage(stageId, ids as string[])}
                        className="space-y-2 flex-1"
                      >
                        <AnimatePresence>
                          {items.map((c) => (
                            <Reorder.Item
                              key={c.id}
                              value={c.id}
                              className="rounded-xl bg-card border border-border p-3 cursor-grab active:cursor-grabbing shadow-sm"
                            >
                              <PipelineCard
                                candidate={c}
                                stage={stageId}
                                onMove={moveCandidate}
                                onRemove={removeCandidate}
                                onUpdateMeta={updateCandidateMeta}
                                onInterviewPrep={openInterviewPrep}
                              />
                            </Reorder.Item>
                          ))}
                        </AnimatePresence>
                      </Reorder.Group>
                    )}
                  </motion.div>
                )
              })}
            </div>
          )}

          {/* Interview Prep Modal */}
          <AnimatePresence>
            {prepCandidate && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setPrepCandidate(null)}
                className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 12 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <Image src={prepCandidate.avatar} alt={prepCandidate.username} width={40} height={40} unoptimized className="w-10 h-10 rounded-xl object-cover" />
                      <div>
                        <h2 className="font-bold font-heading flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-primary" />
                          Interview Prep: {prepCandidate.name || prepCandidate.username}
                        </h2>
                        <p className="text-xs text-muted-foreground">@{prepCandidate.username}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setPrepCandidate(null)}
                      className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground"
                      aria-label="Close modal"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {prepLoading && (
                    <div className="py-12 flex flex-col items-center gap-3 text-sm text-muted-foreground">
                      <Loader2 className="w-6 h-6 text-primary animate-spin" />
                      Generating tailored interview questions...
                    </div>
                  )}

                  {prepError && (
                    <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl p-3">
                      {prepError}
                    </p>
                  )}

                  {prepData && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge className="bg-primary/10 text-primary border-primary/20">{prepData.role}</Badge>
                          {prepData.focus_areas.map((area) => (
                            <Badge key={area} variant="secondary" className="text-[11px]">{area}</Badge>
                          ))}
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="rounded-xl text-xs"
                          onClick={() => {
                            const text = prepData.questions
                              .map((q, i) => `${i + 1}. [${q.category}] ${q.question}\n   Look for: ${q.what_to_look_for}`)
                              .join("\n\n")
                            navigator.clipboard.writeText(text)
                            setCopiedPrep(true)
                            setTimeout(() => setCopiedPrep(false), 2000)
                          }}
                        >
                          {copiedPrep ? <Check className="w-3.5 h-3.5 mr-1 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
                          {copiedPrep ? "Copied" : "Copy Questions"}
                        </Button>
                      </div>

                      <div className="space-y-3">
                        {prepData.questions.map((q, idx) => (
                          <div key={idx} className="rounded-xl border border-border/70 bg-secondary/20 p-4 space-y-1.5">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-primary">
                              {q.category}
                            </span>
                            <p className="text-sm font-medium text-foreground">{q.question}</p>
                            <p className="text-xs text-muted-foreground">
                              <strong className="text-foreground/80">Signals:</strong> {q.what_to_look_for}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}

function PipelineCard({
  candidate,
  stage,
  onMove,
  onRemove,
  onUpdateMeta,
  onInterviewPrep,
}: {
  candidate: PipelineCandidate
  stage: PipelineStage
  onMove: (id: string, stage: PipelineStage) => void
  onRemove: (id: string) => void
  onUpdateMeta: (id: string, patch: Partial<Pick<PipelineCandidate, "notes" | "rating" | "tags">>) => void
  onInterviewPrep: (candidate: PipelineCandidate) => void
}) {
  const stageIdx = PIPELINE_STAGES.findIndex((s) => s.id === stage)
  const prev = PIPELINE_STAGES[stageIdx - 1]
  const next = PIPELINE_STAGES[stageIdx + 1]
  const [editingNotes, setEditingNotes] = useState(false)
  const [notesDraft, setNotesDraft] = useState(candidate.notes || "")
  const [tagInput, setTagInput] = useState("")

  const handleSaveNotes = () => {
    onUpdateMeta(candidate.id, { notes: notesDraft.trim() })
    setEditingNotes(false)
  }

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = tagInput.trim()
    if (!clean) return
    const existing = candidate.tags || []
    if (!existing.includes(clean)) {
      onUpdateMeta(candidate.id, { tags: [...existing, clean] })
    }
    setTagInput("")
  }

  const removeTag = (tag: string) => {
    onUpdateMeta(candidate.id, {
      tags: (candidate.tags || []).filter((t) => t !== tag),
    })
  }

  return (
    <div className="space-y-2">
      <div className="flex items-start gap-2.5">
        <Image
          src={candidate.avatar}
          alt={candidate.username}
          width={36}
          height={36}
          unoptimized
          className="w-9 h-9 rounded-lg object-cover shrink-0"
        />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{candidate.name || candidate.username}</p>
          <p className="text-[11px] text-muted-foreground truncate">@{candidate.username}</p>
        </div>
      </div>

      {/* Star rating */}
      <div className="flex items-center gap-0.5" aria-label="Candidate rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onUpdateMeta(candidate.id, { rating: candidate.rating === n ? 0 : n })}
            className="p-0.5 text-muted-foreground hover:text-amber-400 transition-colors"
            aria-label={`Rate ${n} stars`}
          >
            <Star
              className={cn(
                "w-3 h-3",
                (candidate.rating || 0) >= n ? "fill-amber-400 text-amber-400" : "opacity-40"
              )}
            />
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-1">
        {candidate.topLanguages.slice(0, 2).map((lang) => (
          <Badge key={lang} variant="secondary" className="text-[9px] px-1.5 py-0">
            {lang}
          </Badge>
        ))}
        {(candidate.tags || []).map((tag) => (
          <Badge
            key={tag}
            onClick={() => removeTag(tag)}
            title="Click to remove tag"
            className="text-[9px] px-1.5 py-0 bg-primary/10 text-primary border-primary/20 cursor-pointer hover:bg-red-500/15 hover:text-red-400"
          >
            #{tag}
          </Badge>
        ))}
      </div>

      {candidate.notes && !editingNotes && (
        <p className="text-[11px] text-muted-foreground bg-secondary/40 rounded-lg px-2 py-1.5 line-clamp-2">
          {candidate.notes}
        </p>
      )}

      {editingNotes && (
        <div className="space-y-1.5 pt-1">
          <textarea
            value={notesDraft}
            onChange={(e) => setNotesDraft(e.target.value)}
            placeholder="Recruiter notes..."
            rows={2}
            className="w-full rounded-lg bg-secondary/50 border border-border/60 p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <form onSubmit={handleAddTag} className="flex gap-1">
            <input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              placeholder="Add tag..."
              className="flex-1 min-w-0 h-7 px-2 rounded-lg bg-secondary/50 border border-border/60 text-[11px]"
            />
            <Button type="submit" size="sm" variant="outline" className="h-7 px-2 text-[10px] rounded-lg">
              + Tag
            </Button>
          </form>
          <div className="flex justify-end gap-1">
            <Button type="button" size="sm" variant="ghost" onClick={() => setEditingNotes(false)} className="h-6 px-2 text-[10px]">
              Cancel
            </Button>
            <Button type="button" size="sm" onClick={handleSaveNotes} className="h-6 px-2 text-[10px] rounded-md">
              Save
            </Button>
          </div>
        </div>
      )}

      <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-0.5">
          <Star className="w-2.5 h-2.5" /> {candidate.stars.toLocaleString()}
        </span>
        <span className="flex items-center gap-0.5">
          <GitFork className="w-2.5 h-2.5" /> {candidate.repos}
        </span>
        <span className="font-semibold text-primary">{candidate.score}/100</span>
      </div>
      <div className="flex items-center justify-between gap-1 pt-2 border-t border-border/60">
        <div className="flex items-center gap-0.5">
          <button
            onClick={() => prev && onMove(candidate.id, prev.id)}
            disabled={!prev}
            className="p-1 rounded hover:bg-secondary/60 disabled:opacity-30 disabled:cursor-not-allowed text-muted-foreground"
            aria-label="Move to previous stage"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => next && onMove(candidate.id, next.id)}
            disabled={!next}
            className="p-1 rounded hover:bg-secondary/60 disabled:opacity-30 disabled:cursor-not-allowed text-muted-foreground"
            aria-label="Move to next stage"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => onInterviewPrep(candidate)}
            className="p-1 rounded hover:bg-primary/10 text-muted-foreground hover:text-primary"
            title="AI Interview Questions"
            aria-label="Generate interview questions"
          >
            <Sparkles className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setNotesDraft(candidate.notes || "")
              setEditingNotes((v) => !v)
            }}
            className="p-1 rounded hover:bg-secondary/60 text-muted-foreground hover:text-foreground"
            title="Edit notes & tags"
            aria-label="Edit notes and tags"
          >
            <MessageSquare className="w-3.5 h-3.5" />
          </button>
          <Link
            href={`/profile/${candidate.username}`}
            className="p-1 rounded hover:bg-secondary/60 text-muted-foreground hover:text-primary"
            aria-label="Open profile"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button
            onClick={() => onRemove(candidate.id)}
            className="p-1 rounded hover:bg-red-500/10 text-muted-foreground hover:text-red-400"
            aria-label="Remove candidate"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
