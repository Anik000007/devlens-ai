"use client"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useEffect, useRef } from "react"
import { ThemeToggle } from "@/components/theme-toggle"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Menu, Search, GitBranch, Bell, X, Command, Clock, Trash2 } from "lucide-react"
import { addRecentUser, clearRecentUsers, getRecentUsers } from "@/lib/preferences"

interface NavbarProps {
  onMenuToggle?: () => void
  showSidebarToggle?: boolean
}

export function Navbar({ onMenuToggle, showSidebarToggle }: NavbarProps) {
  const router = useRouter()
  const [search, setSearch] = useState("")
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchFocused, setSearchFocused] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [recentUsers, setRecentUsers] = useState<string[]>([])
  const notifRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setRecentUsers(getRecentUsers())
  }, [])

  useEffect(() => {
    if (!notificationsOpen) return
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotificationsOpen(false)
      }
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNotificationsOpen(false)
    }
    document.addEventListener("mousedown", handleOutside)
    document.addEventListener("keydown", handleEsc)
    return () => {
      document.removeEventListener("mousedown", handleOutside)
      document.removeEventListener("keydown", handleEsc)
    }
  }, [notificationsOpen])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const sanitized = search.replace(/[<>"'&]/g, "").trim().slice(0, 100)
    if (sanitized) {
      setRecentUsers(addRecentUser(sanitized))
      router.push(`/profile/${encodeURIComponent(sanitized)}`)
      setSearch("")
      setSearchOpen(false)
    }
  }

  return (
    <header className="fixed top-0 inset-x-0 z-50 h-16 flex items-center">
      <div className="w-full h-full flex items-center px-4 sm:px-6 glass-panel border-b border-border bg-background/70">
        {/* Left: menu toggle + logo */}
        <div className="flex items-center gap-3">
          {showSidebarToggle && (
            <button
              id="sidebar-toggle-btn"
              onClick={onMenuToggle}
              className="p-2 rounded-xl hover:bg-secondary transition-colors lg:hidden"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
          <Link href="/" id="navbar-logo" className="flex items-center gap-2.5 shrink-0 group">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-md group-hover:shadow-primary/25 transition-shadow duration-300">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path d="M12 2L3 7l9 5 9-5-9-5z" fill="white" />
                <path d="M3 17l9 5 9-5" stroke="white" strokeWidth="2" strokeLinecap="round" />
                <path d="M3 12l9 5 9-5" stroke="white" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
            <span className="font-bold text-sm tracking-tight gradient-text hidden sm:block font-heading">DevLens AI</span>
            <Badge variant="secondary" className="text-[9px] px-1.5 py-0 hidden md:flex bg-primary/10 text-primary border-primary/15">BETA</Badge>
          </Link>
        </div>

        {/* Center: search (desktop) */}
        <form onSubmit={handleSearch} className="flex-1 max-w-md mx-4 hidden md:flex">
          <div className={`relative w-full transition-all duration-300 ${searchFocused ? "scale-[1.02]" : ""}`}>
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              id="navbar-search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              placeholder="Search GitHub username..."
              className={`pl-9 pr-14 h-9 text-sm bg-secondary/50 border-border/40 rounded-xl w-full transition-all duration-300 ${
                searchFocused
                  ? "ring-2 ring-primary/25 border-primary/30 bg-secondary"
                  : "focus-visible:ring-primary"
              }`}
            />
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5 text-[10px] text-muted-foreground/50 pointer-events-none">
              <Command className="w-3 h-3" />K
            </div>
          </div>
        </form>

        {/* Right: actions */}
        <div className="ml-auto flex items-center gap-1">
          {/* Mobile search toggle */}
          <button
            className="md:hidden p-2 rounded-xl hover:bg-secondary transition-colors"
            onClick={() => setSearchOpen(!searchOpen)}
          >
            {searchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
          </button>

          <a
            href="https://github.com/Anik000007/devlens-ai"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="DevLens AI on GitHub"
            title="View repository on GitHub"
            className="hidden sm:flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors px-2 py-1.5 rounded-xl hover:bg-secondary"
          >
            <GitBranch className="w-4 h-4" />
          </a>

          <div className="relative" ref={notifRef}>
            <button
              type="button"
              aria-label="Recent activity"
              onClick={() => {
                setRecentUsers(getRecentUsers())
                setNotificationsOpen((v) => !v)
              }}
              className="relative p-2 rounded-xl hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground"
            >
              <Bell className="w-4 h-4" />
              {recentUsers.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              )}
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-border bg-card shadow-xl p-3 z-50">
                <div className="flex items-center justify-between mb-2 px-1">
                  <span className="text-xs font-semibold text-foreground">Recent Profiles</span>
                  {recentUsers.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        clearRecentUsers()
                        setRecentUsers([])
                      }}
                      className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      Clear
                    </button>
                  )}
                </div>
                {recentUsers.length === 0 ? (
                  <p className="text-xs text-muted-foreground px-1 py-3 text-center">
                    No recent profile searches yet.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {recentUsers.map((user) => (
                      <Link
                        key={user}
                        href={`/profile/${encodeURIComponent(user)}`}
                        onClick={() => setNotificationsOpen(false)}
                        className="flex items-center gap-2 px-2 py-1.5 rounded-xl text-xs hover:bg-secondary transition-colors text-foreground"
                      >
                        <Clock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                        <span className="truncate font-mono">@{user}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <ThemeToggle />

          <Link href="/explore">
            <Button
              id="navbar-analyze-btn"
              size="sm"
              className="ml-1.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-md shadow-primary/15 hover:shadow-primary/25 transition-all duration-300 hidden sm:flex"
            >
              Explore →
            </Button>
          </Link>
        </div>
      </div>

      {/* Mobile search bar drop-down */}
      {searchOpen && (
        <div className="absolute top-16 left-0 right-0 px-4 py-3 bg-background/95 backdrop-blur-xl border-b border-border md:hidden">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Enter GitHub username..."
                className="pl-9 h-9 text-sm bg-secondary border-border/50 rounded-xl w-full"
              />
            </div>
            <Button type="submit" size="sm" className="rounded-xl">Search</Button>
          </form>
        </div>
      )}
    </header>
  )
}
