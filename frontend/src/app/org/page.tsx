"use client"
import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { Navbar } from "@/components/navbar"
import { Sidebar } from "@/components/sidebar"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Building2, Search, ArrowRight } from "lucide-react"
import { cn } from "@/lib/utils"

const FEATURED_ORGS = [
  { org: "vercel", tag: "Frontend & Cloud" },
  { org: "fastapi", tag: "Python APIs" },
  { org: "facebook", tag: "Open Source & AI" },
  { org: "rust-lang", tag: "Systems" },
  { org: "supabase", tag: "Backend & Postgres" },
  { org: "langchain-ai", tag: "AI Tooling" },
]

export default function OrgsIndexPage() {
  const router = useRouter()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [query, setQuery] = useState("")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = query.trim().replace(/[<>"'&]/g, "")
    if (clean) {
      router.push(`/org/${encodeURIComponent(clean)}`)
    }
  }

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar open={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} />

      <div className={cn("flex-1 flex flex-col transition-all duration-300", sidebarOpen ? "lg:pl-[220px]" : "lg:pl-16")}>
        <Navbar showSidebarToggle onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />

        <main className="flex-1 pt-20 pb-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto w-full">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
            <div className="flex items-center gap-2.5 mb-2">
              <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
                <Building2 className="w-4 h-4 text-primary" />
              </div>
              <h1 className="text-2xl font-bold font-heading">Organization Analytics</h1>
            </div>
            <p className="text-sm text-muted-foreground">
              Inspect GitHub organization health, bus factor, top maintainers, and repository quality.
            </p>
          </motion.div>

          <motion.form
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            onSubmit={handleSubmit}
            className="flex gap-3 mb-10 p-4 rounded-2xl border border-border/60 bg-card"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter GitHub organization name (e.g. vercel, fastapi)..."
                className="pl-9 h-11 rounded-xl bg-secondary/50 border-border/50"
              />
            </div>
            <Button type="submit" className="h-11 px-6 rounded-xl font-semibold bg-gradient-to-r from-primary to-accent">
              Analyze Org
            </Button>
          </motion.form>

          <div>
            <p className="text-xs uppercase tracking-wider text-muted-foreground mb-3">
              Popular Organizations
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {FEATURED_ORGS.map(({ org, tag }) => (
                <Link
                  key={org}
                  href={`/org/${org}`}
                  className="group flex items-center justify-between p-4 rounded-2xl border border-border/60 bg-card hover:border-primary/40 hover:bg-primary/5 transition-all"
                >
                  <div>
                    <p className="font-semibold text-sm font-heading group-hover:text-primary transition-colors">
                      @{org}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">{tag}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                </Link>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
