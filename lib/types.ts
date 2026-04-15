export type DailyTaskCategory =
  | 'priority-today'
  | 'priority-scheduled'
  | 'admin'
  | 'fun'

// Core Task Types - Unlimited nesting support
export interface Task {
  id: string
  title: string
  description?: string
  completed: boolean
  category: DailyTaskCategory
  children: Task[]
  parentId: string | null
  createdAt: string
  completedAt?: string
  order: number
  
  // Timer
  timer?: TaskTimer
  
  // Link to ongoing task
  ongoingTaskId?: string
  contributionValue?: number
  contributionApplied?: boolean
  
  // Folder organization
  folderId?: string
}

export interface TemplateTask {
  id: string
  title: string
  completed: boolean
  completedAt?: string
  children: TemplateTask[]
  duration?: number // in minutes
  timer?: TaskTimer
  createdAt: string
  folderId?: string
}

export interface TaskTimer {
  duration: number // in seconds
  startedAt?: string
  isRunning: boolean
  isExpired: boolean
  completedAt?: string
  minutesSaved?: number
  minutesOvertime?: number
}

// Tracking and analytics
export interface TaskCompletion {
  id: string
  taskId: string
  taskTitle: string
  date: string
  completedAt: string
  durationSeconds?: number // time taken to complete
  hadTimer: boolean
  timerDuration?: number
  wasOnTime: boolean // completed before timer expired
  minutesSaved?: number
  minutesOvertime?: number
  depth: number // nesting level
}

// Daily Record - stores task tree for each day
export interface DailyRecord {
  id: string
  date: string // YYYY-MM-DD format
  tasks: Task[]
  createdAt: string
  updatedAt: string
  folderId?: string
}

// Ongoing Task - long-term goals
export interface OngoingTask {
  id: string
  title: string
  description?: string
  targetValue: number
  currentValue: number
  unit: string // e.g., "applications", "hours", "pages"
  startDate: string
  endDate?: string
  completed: boolean
  completedAt?: string
  createdAt: string
  updatedAt: string
  folderId?: string
}

// Folder for organization
export interface Folder {
  id: string
  name: string
  color?: string
  parentId: string | null
  children: Folder[]
  createdAt: string
  type: 'daily' | 'ongoing' | 'templates' | 'mixed'
}

// Gamification
export interface GamificationState {
  coins: number
  enabled: boolean
  nifflerActive: boolean
  activeNifflers: NifflerInstance[]
}

// Tracking and Analytics State
export interface TrackingState {
  completions: TaskCompletion[]
  dailyStats: Record<string, DailyStat>
}

export interface DailyStat {
  date: string
  tasksCompleted: number
  tasksOnTime: number
  tasksLate: number
  totalMinutesSaved: number
  totalMinutesOvertime: number
  completionsByHour: Record<number, number> // hour -> count
}

export interface NifflerInstance {
  id: string
  taskId: string
  enteredAt?: string // when niffler got in (timer expired)
  coinsStolen: number
  caught: boolean
}

// Settings
export interface AppSettings {
  theme: 'light' | 'dark' | 'system'
  celebrationEffects: boolean
  gamificationEnabled: boolean
  sharingMode: 'private' | 'specific' | 'public'
  sharedWith: string[]
}

// Calendar View Types
export type CalendarView = 'day' | 'week' | 'month' | 'year'

export interface CalendarDay {
  date: string
  hasAnyTasks: boolean
  totalTasks: number
  completedTasks: number
  isFullyComplete: boolean
  isPartiallyComplete: boolean
}

// App State
export interface AppState {
  // Daily Records
  dailyRecords: Record<string, DailyRecord>
  currentDate: string
  selectedDate: string
  calendarView: CalendarView
  
  // Ongoing Tasks
  ongoingTasks: OngoingTask[]

  // Templates
  templateTasks: TemplateTask[]
  
  // Folders
  folders: Folder[]
  
  // Gamification
  gamification: GamificationState
  
  // Tracking
  tracking: TrackingState
  
  // Settings
  settings: AppSettings
  
  // UI State
  sidebarOpen: boolean
  activeTab: 'daily' | 'deadline' | 'ongoing' | 'folders' | 'templates' | 'settings' | 'analytics'
  
  // Syncing
  lastSynced?: string
  isSyncing: boolean
}

// Action Types for Store
export interface TaskActions {
  // Task CRUD
  addTask: (parentId: string | null, date: string, task?: Partial<Task>) => Task
  updateTask: (taskId: string, date: string, updates: Partial<Task>) => void
  deleteTask: (taskId: string, date: string) => void
  duplicateTask: (taskId: string, date: string) => void
  toggleTaskComplete: (taskId: string, date: string) => void
  
  // Hierarchy
  moveTask: (taskId: string, newParentId: string | null, date: string, newIndex?: number) => void
  indentTask: (taskId: string, date: string) => void
  outdentTask: (taskId: string, date: string) => void
  reorderTasks: (parentId: string | null, date: string, taskIds: string[]) => void
  
  // Timer
  startTimer: (taskId: string, date: string, durationMinutes: number) => void

  // Templates
  addTaskFromTemplate: (
    date: string,
    category: DailyTaskCategory,
    templateTaskId: string,
    quantity?: number
  ) => void
  
  // Linking
  linkToOngoingTask: (taskId: string, date: string, ongoingTaskId: string, contributionValue: number) => void
  unlinkFromOngoingTask: (taskId: string, date: string) => void
}

export interface TemplateTaskActions {
  addTemplateTask: (parentId: string | null, task?: Partial<TemplateTask>) => TemplateTask
  updateTemplateTask: (taskId: string, updates: Partial<TemplateTask>) => void
  deleteTemplateTask: (taskId: string) => void
  duplicateTemplateTask: (taskId: string) => void
  toggleTemplateTaskComplete: (taskId: string) => void
  setTemplateTimer: (taskId: string, durationMinutes?: number) => void
  startTemplateTimer: (taskId: string, durationMinutes?: number) => void
}

export interface OngoingTaskActions {
  addOngoingTask: (task: Partial<OngoingTask>) => OngoingTask
  updateOngoingTask: (taskId: string, updates: Partial<OngoingTask>) => void
  deleteOngoingTask: (taskId: string) => void
  contributeToOngoingTask: (taskId: string, value: number) => void
  toggleOngoingTaskComplete: (taskId: string) => void
}

export interface FolderActions {
  addFolder: (folder: Partial<Folder>) => Folder
  updateFolder: (folderId: string, updates: Partial<Folder>) => void
  deleteFolder: (folderId: string) => void
  moveToFolder: (itemId: string, folderId: string | null, itemType: 'daily' | 'ongoing' | 'template') => void
}

export interface GamificationActions {
  addCoins: (amount: number) => void
  removeCoins: (amount: number) => void
  toggleGamification: (enabled: boolean) => void
  spawnNiffler: (taskId: string) => void
  catchNiffler: (taskId: string, caught: boolean, coinsRecovered?: number) => void
  nifflerEnters: (taskId: string) => void
}

export interface TrackingActions {
  recordCompletion: (completion: TaskCompletion) => void
  getProductivityByHour: () => Record<number, number>
  getProductivityByDay: (startDate: string, endDate: string) => DailyStat[]
  getCompletionStats: () => { onTime: number; late: number; total: number }
}

export interface CalendarActions {
  setSelectedDate: (date: string) => void
  setCalendarView: (view: CalendarView) => void
  navigateCalendar: (direction: 'prev' | 'next') => void
  goToToday: () => void
}

export interface SettingsActions {
  updateSettings: (updates: Partial<AppSettings>) => void
  toggleTheme: () => void
  toggleCelebrations: () => void
}

// Utility types
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P]
}
