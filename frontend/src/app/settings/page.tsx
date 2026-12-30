"use client"
import { useState, useSyncExternalStore } from "react"
import { motion } from "framer-motion"
import { Navbar } from "@/components/navbar"
import { Sidebar } from "@/components/sidebar"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Settings, Sun, Moon, Palette, Globe, Keyboard, User, Check, RotateCcw } from "lucide-react"
import { cn } from "@/lib/utils"
import { useTheme } from "next-themes"
import { SHORTCUTS, ShortcutList } from "@/components/keyboard-shortcuts-provider"
import {
  getApiBaseUrl,
  getDefaultApiBaseUrl,
  setApiBaseUrl,
  getDefaultUsername,
  setDefaultUsername,
  subscribePreferences,
} from "@/lib/preferences"

export default function SettingsPage() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const { theme, setTheme } = useTheme()
  const storedApiUrl = useSyncExternalStore(
    subscribePreferences,
    getApiBaseUrl,
    getDefaultApiBaseUrl
  )
  const storedDefaultUser = useSyncExternalStore(
    subscribePreferences,
    getDefaultUsername,
    () => "torvalds"
  )
  const [apiUrlDraft, setApiUrlDraft] = useState<string | null>(null)
  const [defaultUserDraft, setDefaultUserDraft] = useState<string | null>(null)
  const [savedBanner, setSavedBanner] = useState("")

  const apiUrl = apiUrlDraft ?? storedApiUrl
  const defaultUser = defaultUserDraft ?? storedDefaultUser

  const showSaved = (msg: string) => {
    setSavedBanner(msg)
    setTimeout(() => setSavedBanner(""), 2500)
  }

  const handleSaveApiUrl = (e: React.FormEvent) => {
    e.preventDefault()
    setApiBaseUrl(apiUrl)
    setApiUrlDraft(null)
    showSaved("Backend URL saved")
  }

  const handleResetApiUrl = () => {
    setApiBaseUrl("")
    setApiUrlDraft(null)
    showSaved("Backend URL reset to default")
  }

  const handleSaveDefaultUser = (e: React.FormEvent) => {
    e.preventDefault()
    setDefaultUsername(defaultUser)
    setDefaultUserDraft(null)
    showSaved("Default dashboard user saved")
  }

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar open={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} />
      <div className={cn("flex-1 flex flex-col transition-all duration-300", sidebarOpen ? "lg:pl-[220px]" : "lg:pl-16")}>
        <Navbar showSidebarToggle onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />
        <main className="flex-1 pt-20 pb-8 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto w-full">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
            <div className="flex items-center gap-2 mb-2">
              <Settings className="w-5 h-5 text-primary" />
              <h1 className="text-2xl font-bold">Settings</h1>
            </div>
            <p className="text-sm text-muted-foreground">Customize your DevLens AI experience</p>
          </motion.div>

          <div className="space-y-6">
            {/* Appearance */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="rounded-2xl border border-border bg-card p-6">
              <h2 className="font-semibold flex items-center gap-2 mb-4"><Palette className="w-4 h-4 text-primary" /> Appearance</h2>
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-medium mb-2">Theme</p>
                  <div className="flex flex-wrap gap-3">
                    {[
                      { value: "dark", label: "Dark", icon: Moon },
                      { value: "light", label: "Light", icon: Sun },
                    ].map(({ value, label, icon: Icon }) => (
                      <button key={value} onClick={() => setTheme(value)}
                        className={cn("flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm transition-all",
                          theme === value
                            ? "border-primary bg-primary/10 text-primary font-medium"
                            : "border-border bg-secondary/50 text-muted-foreground hover:border-primary/30"
                        )}>
                        <Icon className="w-4 h-4" />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>

            {/* API & Preferences */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
              className="rounded-2xl border border-border bg-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold flex items-center gap-2"><Globe className="w-4 h-4 text-primary" /> API & Defaults</h2>
                {savedBanner && (
                  <span className="inline-flex items-center gap-1 text-xs text-emerald-500 font-medium">
                    <Check className="w-3.5 h-3.5" /> {savedBanner}
                  </span>
                )}
              </div>
              <div className="space-y-5">
                <form onSubmit={handleSaveApiUrl} className="space-y-2">
                  <p className="text-sm font-medium">Backend URL</p>
                  <div className="flex flex-wrap gap-2">
                    <Input
                      value={apiUrl}
                      onChange={(e) => setApiUrlDraft(e.target.value)}
                      placeholder={getDefaultApiBaseUrl()}
                      className="flex-1 min-w-[220px] bg-secondary border-border rounded-xl text-sm"
                    />
                    <Button type="submit" size="sm" className="rounded-xl">Save</Button>
                    <Button type="button" size="sm" variant="outline" onClick={handleResetApiUrl} className="rounded-xl">
                      <RotateCcw className="w-3.5 h-3.5 mr-1" /> Reset
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Overrides <code className="text-primary">NEXT_PUBLIC_API_URL</code> locally in this browser.
                  </p>
                </form>

                <form onSubmit={handleSaveDefaultUser} className="space-y-2 pt-2 border-t border-border/60">
                  <p className="text-sm font-medium flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-primary" /> Default Dashboard Username
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Input
                      value={defaultUser}
                      onChange={(e) => setDefaultUserDraft(e.target.value)}
                      placeholder="torvalds"
                      className="flex-1 min-w-[220px] bg-secondary border-border rounded-xl text-sm font-mono"
                    />
                    <Button type="submit" size="sm" className="rounded-xl">Save</Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Initial GitHub username loaded when opening the Dashboard.
                  </p>
                </form>
              </div>
            </motion.div>

            {/* Keyboard shortcuts */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
              className="rounded-2xl border border-border bg-card p-6">
              <h2 className="font-semibold flex items-center gap-2 mb-4"><Keyboard className="w-4 h-4 text-primary" /> Keyboard Shortcuts</h2>
              <p className="text-xs text-muted-foreground mb-4">
                Press <kbd className="inline-flex items-center min-w-[1.5rem] justify-center text-[10px] font-mono font-medium px-1.5 py-0.5 bg-foreground/5 border border-border rounded-md text-foreground">?</kbd> anywhere to open the shortcut help overlay. Chord shortcuts start with <kbd className="inline-flex items-center min-w-[1.5rem] justify-center text-[10px] font-mono font-medium px-1.5 py-0.5 bg-foreground/5 border border-border rounded-md text-foreground">G</kbd> followed by a letter within 1.5 seconds.
              </p>
              <ShortcutList shortcuts={SHORTCUTS} />
            </motion.div>
          </div>
        </main>
      </div>
    </div>
  )
}
