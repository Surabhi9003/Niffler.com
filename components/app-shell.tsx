"use client"

import { useState } from "react"
import { 
  Calendar, 
  ListTodo,
  Target, 
  Folder, 
  Settings,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Layers,
  Maximize2,
  Bell,
LayoutTemplate
} from "lucide-react"
import { useStore } from "@/lib/store"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { CoinDisplay } from "./gamification/coin-display"
import { CalendarView } from "./calendar/calendar-view"
import { TaskList } from "./tasks/task-list"
import { OngoingTasksList } from "./ongoing/ongoing-tasks-list"
import { FoldersPanel } from "./folders/folders-panel"
import { SettingsPanel } from "./settings/settings-panel"
import { ScrollArea } from "@/components/ui/scroll-area"
import { TemplatesPanel } from "./templates/templates-panel"

type Tab = 'daily' | 'deadline' | 'ongoing' | 'folders' | 'templates' | 'settings'

export function AppShell() {
  const [activeTab, setActiveTab] = useState<Tab>('daily')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [dailySections, setDailySections] = useState({
    sidebar: true,
    calendar: true,
    tasks: true,
  })

  const selectedDate = useStore(state => state.selectedDate)
  const gamificationEnabled = useStore(state => state.settings.gamificationEnabled)

  const formatDisplayDate = (dateStr: string) => {
    const date = new Date(dateStr)
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    if (dateStr === today.toISOString().split('T')[0]) return 'Today'
    if (dateStr === yesterday.toISOString().split('T')[0]) return 'Yesterday'
    if (dateStr === tomorrow.toISOString().split('T')[0]) return 'Tomorrow'

    return date.toLocaleDateString('en-US', { 
      weekday: 'long',
      month: 'long', 
      day: 'numeric' 
    })
  }

  const tabs = [
{ id: 'daily' as Tab, icon: Calendar, label: 'Daily' },
{ id: 'deadline' as Tab, icon: Bell, label: 'Deadline' },
{ id: 'ongoing' as Tab, icon: Target, label: 'Goals' },
{ id: 'folders' as Tab, icon: Folder, label: 'Folders' },
{ id: 'templates' as Tab, icon: LayoutTemplate, label: 'Templates' },
{ id: 'settings' as Tab, icon: Settings, label: 'Settings' },
]

  const toggleDailySection = (section: keyof typeof dailySections) => {
    setDailySections((current) => {
      const openSectionCount = Object.values(current).filter(Boolean).length

      if (current[section] && openSectionCount === 1) {
        return current
      }

      return {
        ...current,
        [section]: !current[section],
      }
    })
  }

  const focusDailySection = (section: keyof typeof dailySections) => {
    setDailySections({
      sidebar: section === "sidebar",
      calendar: section === "calendar",
      tasks: section === "tasks",
    })
  }

  const resetDailySections = () => {
    setDailySections({
      sidebar: true,
      calendar: true,
      tasks: true,
    })
  }

  const sidebarCollapsed = !dailySections.sidebar
  const calendarCollapsed = !dailySections.calendar
  const taskCollapsed = !dailySections.tasks

  const getPanelWidthClass = (section: "calendar" | "tasks") => {
    if (section === "calendar") {
      return calendarCollapsed
        ? "w-16"
        : taskCollapsed
          ? "flex-1 min-w-0 max-w-[40rem]"
          : "w-[22rem]"
    }

    return taskCollapsed
      ? "w-16"
      : calendarCollapsed
        ? "flex-1 min-w-0"
        : "flex-1 min-w-0"
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-md border-b">
        <div className="flex items-center justify-between px-4 h-14">
          <div className="flex items-center gap-3">
            {/* Mobile menu toggle */}
            <Button
              variant="ghost"
              size="sm"
              className="lg:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </Button>

            {/* Logo */}
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <Layers className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="font-semibold text-lg hidden sm:inline">DeepPath</span>
            </div>
          </div>

          {/* Center - Current date */}
          <div className="text-center">
            <h1 className="font-semibold text-foreground">
              {formatDisplayDate(selectedDate)}
            </h1>
          </div>

          {/* Right - Coins */}
          <div className="flex items-center gap-2">
            {gamificationEnabled && <CoinDisplay />}
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar - Desktop */}
        <aside className={cn(
          "hidden lg:flex shrink-0 flex-col border-r bg-sidebar transition-all duration-300",
          "h-[calc(100vh-3.5rem)] sticky top-14",
          sidebarCollapsed ? "w-16" : "w-64"
        )}>
          <div className="border-b px-2 py-2">
            <div className={cn("flex items-center gap-2", sidebarCollapsed && "justify-center")}>
              {!sidebarCollapsed && (
                <span className="px-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Navigation
                </span>
              )}
              <div className="ml-auto flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => focusDailySection("sidebar")}
                  className="h-8 w-8 p-0"
                  title="Focus sidebar"
                >
                  <Maximize2 className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => toggleDailySection("sidebar")}
                  className="h-8 w-8 p-0"
                  title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                >
                  {sidebarCollapsed ? (
                    <ChevronRight className="h-4 w-4" />
                  ) : (
                    <ChevronLeft className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </div>

          <div className="flex-1 flex flex-col py-4">
            {/* Navigation tabs */}
            <nav className="space-y-1 px-2">
              {tabs.map((tab) => {
                const Icon = tab.icon
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors",
                      activeTab === tab.id 
                        ? "bg-primary text-primary-foreground" 
                        : "hover:bg-sidebar-accent text-sidebar-foreground"
                    )}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    {!sidebarCollapsed && (
                      <span className="font-medium">{tab.label}</span>
                    )}
                  </button>
                )
              })}
            </nav>
          </div>
        </aside>

        {/* Mobile sidebar */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50 bg-background/80 backdrop-blur-sm">
            <div className="fixed inset-y-0 left-0 w-64 bg-sidebar border-r animate-slide-in-right">
              <div className="p-4">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                      <Layers className="h-5 w-5 text-primary-foreground" />
                    </div>
                    <span className="font-semibold">DeepPath</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <X className="h-5 w-5" />
                  </Button>
                </div>

                <nav className="space-y-1">
                  {tabs.map((tab) => {
                    const Icon = tab.icon
                    return (
                      <button
                        key={tab.id}
                        onClick={() => {
                          setActiveTab(tab.id)
                          setMobileMenuOpen(false)
                        }}
                        className={cn(
                          "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors",
                          activeTab === tab.id 
                            ? "bg-primary text-primary-foreground" 
                            : "hover:bg-sidebar-accent"
                        )}
                      >
                        <Icon className="h-5 w-5" />
                        <span className="font-medium">{tab.label}</span>
                      </button>
                    )
                  })}
                </nav>
              </div>
            </div>
          </div>
        )}

        {/* Main content */}
        <main className="flex-1 flex overflow-hidden">
          {activeTab === 'daily' ? (
            <div className="flex-1 overflow-hidden">
              <div className="hidden h-full lg:flex">
                <section
                  className={cn(
                    "border-r bg-card/70 transition-all duration-300",
                    "h-[calc(100vh-3.5rem)] sticky top-14 overflow-hidden",
                    getPanelWidthClass("calendar")
                  )}
                >
                  <div className="flex h-full flex-col">
                    <div className="border-b px-3 py-2">
                      <div className="flex items-center gap-2">
                        <div className={cn("flex items-center gap-2", calendarCollapsed && "justify-center")}>
                          <Calendar className="h-4 w-4 text-primary" />
                          {!calendarCollapsed && (
                            <span className="text-sm font-semibold text-foreground">Calendar</span>
                          )}
                        </div>
                        <div className="ml-auto flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => focusDailySection("calendar")}
                            className="h-8 w-8 p-0"
                            title="Focus calendar"
                          >
                            <Maximize2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleDailySection("calendar")}
                            className="h-8 w-8 p-0"
                            title={calendarCollapsed ? "Expand calendar" : "Collapse calendar"}
                          >
                            {calendarCollapsed ? (
                              <ChevronRight className="h-4 w-4" />
                            ) : (
                              <ChevronLeft className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>

                    {calendarCollapsed ? (
                      <div className="flex flex-1 items-start justify-center pt-4">
                        <Calendar className="h-5 w-5 text-muted-foreground" />
                      </div>
                    ) : (
                      <div className="flex-1 overflow-hidden p-4">
                        <CalendarView />
                      </div>
                    )}
                  </div>
                </section>

                <section
                  className={cn(
                    "min-w-0 bg-background transition-all duration-300",
                    "h-[calc(100vh-3.5rem)] sticky top-14",
                    getPanelWidthClass("tasks")
                  )}
                >
                  <div className="flex h-full flex-col">
                    <div className="border-b bg-background/90 px-3 py-2 backdrop-blur-sm">
                      <div className="flex items-center gap-2">
                        <div className={cn("flex items-center gap-2", taskCollapsed && "justify-center")}>
                          <ListTodo className="h-4 w-4 text-primary" />
                          {!taskCollapsed && (
                            <span className="text-sm font-semibold text-foreground">Task panel</span>
                          )}
                        </div>
                        <div className="ml-auto flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={resetDailySections}
                            className="h-8 px-2 text-xs"
                            title="Show all sections"
                          >
                            Show all
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => focusDailySection("tasks")}
                            className="h-8 w-8 p-0"
                            title="Focus tasks"
                          >
                            <Maximize2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleDailySection("tasks")}
                            className="h-8 w-8 p-0"
                            title={taskCollapsed ? "Expand tasks" : "Collapse tasks"}
                          >
                            {taskCollapsed ? (
                              <ChevronLeft className="h-4 w-4" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>

                    {taskCollapsed ? (
                      <div className="flex flex-1 items-start justify-center pt-4">
                        <ListTodo className="h-5 w-5 text-muted-foreground" />
                      </div>
                    ) : (
                      <div className="flex-1 overflow-y-auto">
                        <div className="mx-auto max-w-3xl p-6">
                          <TaskList date={selectedDate} />
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              </div>

              <div className="h-full lg:hidden overflow-y-auto">
                <div className="p-4 lg:p-6 max-w-3xl mx-auto">
                  <div className="mb-4">
                    <CalendarView />
                  </div>

                  <TaskList date={selectedDate} />
                </div>
              </div>
            </div>
          ) : (
            <ScrollArea className="flex-1">
              <div className="p-4 lg:p-6 max-w-3xl mx-auto">
                {activeTab === 'deadline' && (
                  <div className="py-12 text-center text-muted-foreground"> Deadline section </div> )}
                  {activeTab === 'ongoing' && <OngoingTasksList />} {activeTab === 'folders' &&
                  <FoldersPanel />} {activeTab === 'templates' && <TemplatesPanel />} {activeTab === 'settings' &&
                      <SettingsPanel />}
              </div>
            </ScrollArea>
          )}
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-card border-t z-40">
        <div className="flex items-center justify-around py-2">
          {tabs.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-colors",
                  activeTab === tab.id 
                    ? "text-primary" 
                    : "text-muted-foreground"
                )}
              >
                <Icon className="h-5 w-5" />
                <span className="text-xs font-medium">{tab.label}</span>
              </button>
            )
          })}
        </div>
      </nav>

      {/* Bottom padding for mobile nav */}
      <div className="lg:hidden h-20" />
    </div>
  )
}
