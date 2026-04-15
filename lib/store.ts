import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { 
  AppState, 
  Task, 
  TemplateTask,
  DailyTaskCategory,
  DailyRecord, 
  OngoingTask, 
  Folder,
  TaskActions,
  TemplateTaskActions,
  OngoingTaskActions,
  FolderActions,
  GamificationActions,
  CalendarActions,
  SettingsActions,
  TrackingActions,
  CalendarView,
  AppSettings,
  TaskCompletion,
  DailyStat,
  TrackingState
} from './types'

export const DAILY_TASK_CATEGORIES: { id: DailyTaskCategory; label: string }[] = [
  { id: 'priority-today', label: 'Priority Today' },
  { id: 'priority-scheduled', label: 'Priority Scheduled' },
  { id: 'admin', label: 'Admin' },
  { id: 'fun', label: 'Fun' },
]

const DEFAULT_DAILY_TASK_CATEGORY: DailyTaskCategory = 'priority-today'

// Helper to generate unique IDs
const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

// Get today's date in YYYY-MM-DD format
const getToday = () => new Date().toISOString().split('T')[0]

// Helper to find task recursively
const findTask = (tasks: Task[], taskId: string): Task | null => {
  for (const task of tasks) {
    if (task.id === taskId) return task
    const found = findTask(task.children, taskId)
    if (found) return found
  }
  return null
}

// Helper to find parent of a task
const findParentTask = (tasks: Task[], taskId: string, parent: Task | null = null): Task | null => {
  for (const task of tasks) {
    if (task.id === taskId) return parent
    const found = findParentTask(task.children, taskId, task)
    if (found !== null) return found
  }
  return null
}

// Helper to remove task from tree
const removeTask = (tasks: Task[], taskId: string): Task[] => {
  return tasks.reduce<Task[]>((nextTasks, task) => {
    if (task.id === taskId) {
      return nextTasks
    }

    nextTasks.push({
      ...task,
      children: removeTask(task.children, taskId),
    })

    return nextTasks
  }, [])
}

// Helper to update task in tree
const updateTaskInTree = (tasks: Task[], taskId: string, updates: Partial<Task>): Task[] => {
  return tasks.map(task => {
    if (task.id === taskId) {
      return { ...task, ...updates }
    }
    return { ...task, children: updateTaskInTree(task.children, taskId, updates) }
  })
}

// Helper to add task to parent
const addTaskToParent = (tasks: Task[], parentId: string | null, newTask: Task): Task[] => {
  if (parentId === null) {
    return [...tasks, newTask]
  }
  return tasks.map(task => {
    if (task.id === parentId) {
      return { ...task, children: [...task.children, newTask] }
    }
    return { ...task, children: addTaskToParent(task.children, parentId, newTask) }
  })
}

const cloneTimerConfiguration = (timer?: Task["timer"]): Task["timer"] => {
  if (!timer) return undefined

  return {
    duration: timer.duration,
    isRunning: false,
    isExpired: false,
    startedAt: undefined,
    completedAt: undefined,
    minutesSaved: undefined,
    minutesOvertime: undefined,
  }
}

const normalizeTaskTree = (
  tasks: Task[],
  parentId: string | null = null,
  fallbackCategory: DailyTaskCategory = DEFAULT_DAILY_TASK_CATEGORY
): Task[] =>
  tasks.map((task, index) => {
    const category = task.category ?? fallbackCategory

    return {
      ...task,
      category,
      parentId,
      order: typeof task.order === 'number' ? task.order : index,
      children: normalizeTaskTree(task.children ?? [], task.id, category),
    }
  })

const normalizeDailyRecord = (record: DailyRecord): DailyRecord => ({
  ...record,
  tasks: syncTaskCompletionState(normalizeTaskTree(record.tasks ?? [])),
})

const normalizeDailyRecords = (records: Record<string, DailyRecord>): Record<string, DailyRecord> =>
  Object.fromEntries(
    Object.entries(records).map(([date, record]) => [date, normalizeDailyRecord(record)])
  )

const normalizeTemplateTree = (
  tasks: TemplateTask[],
  isRoot = true
): TemplateTask[] =>
  tasks.map(task => ({
    ...task,
    folderId: isRoot ? task.folderId : undefined,
    children: normalizeTemplateTree(task.children ?? [], false),
  }))

const normalizeTemplateTasks = (tasks: TemplateTask[]): TemplateTask[] =>
  syncTemplateCompletionState(normalizeTemplateTree(tasks ?? []))

const cloneTemplateTimerConfiguration = (timer?: TemplateTask["timer"]): TemplateTask["timer"] => {
  if (!timer) return undefined

  return {
    duration: timer.duration,
    isRunning: false,
    isExpired: false,
    startedAt: undefined,
    completedAt: undefined,
    minutesSaved: undefined,
    minutesOvertime: undefined,
  }
}

// Helper to duplicate task and all children
const duplicateTaskRecursive = (task: Task, newParentId: string | null): Task => {
  const newId = generateId()
  return {
    ...task,
    id: newId,
    parentId: newParentId,
    category: task.category,
    completed: false,
    completedAt: undefined,
    timer: cloneTimerConfiguration(task.timer),
    contributionApplied: false,
    createdAt: new Date().toISOString(),
    children: task.children.map(child => duplicateTaskRecursive(child, newId))
  }
}

const syncTaskCompletionState = (tasks: Task[]): Task[] => {
  return tasks.map(task => {
    const children = syncTaskCompletionState(task.children)

    if (children.length === 0) {
      return {
        ...task,
        children,
      }
    }

    const allChildrenComplete = children.every(child => child.completed)

    return {
      ...task,
      children,
      completed: allChildrenComplete,
      completedAt: allChildrenComplete
        ? task.completedAt ?? new Date().toISOString()
        : undefined,
      timer: (() => {
        const derivedDuration = children.reduce(
          (total, child) => total + (child.timer?.duration ?? 0),
          0
        )

        if (derivedDuration <= 0 && !task.timer?.isRunning) {
          return undefined
        }

        return {
          duration: derivedDuration,
          isRunning: task.timer?.isRunning ?? false,
          isExpired: task.timer?.isExpired ?? false,
          startedAt: task.timer?.startedAt,
          completedAt: task.timer?.completedAt,
          minutesSaved: task.timer?.minutesSaved,
          minutesOvertime: task.timer?.minutesOvertime,
        }
      })(),
    }
  })
}

const findTemplateTask = (tasks: TemplateTask[], taskId: string): TemplateTask | null => {
  for (const task of tasks) {
    if (task.id === taskId) return task
    const found = findTemplateTask(task.children, taskId)
    if (found) return found
  }
  return null
}

const findTemplateParentTask = (
  tasks: TemplateTask[],
  taskId: string,
  parent: TemplateTask | null = null
): TemplateTask | null => {
  for (const task of tasks) {
    if (task.id === taskId) return parent
    const found = findTemplateParentTask(task.children, taskId, task)
    if (found !== null) return found
  }
  return null
}

const removeTemplateTask = (tasks: TemplateTask[], taskId: string): TemplateTask[] => {
  return tasks
    .filter(task => task.id !== taskId)
    .map(task => ({
      ...task,
      children: removeTemplateTask(task.children, taskId),
    }))
}

const updateTemplateTaskInTree = (
  tasks: TemplateTask[],
  taskId: string,
  updates: Partial<TemplateTask>
): TemplateTask[] => {
  return tasks.map(task => {
    if (task.id === taskId) {
      return { ...task, ...updates }
    }

    return {
      ...task,
      children: updateTemplateTaskInTree(task.children, taskId, updates),
    }
  })
}

const addTemplateTaskToParent = (
  tasks: TemplateTask[],
  parentId: string | null,
  newTask: TemplateTask
): TemplateTask[] => {
  if (parentId === null) {
    return [...tasks, newTask]
  }

  return tasks.map(task => {
    if (task.id === parentId) {
      return { ...task, children: [...task.children, newTask] }
    }

    return {
      ...task,
      children: addTemplateTaskToParent(task.children, parentId, newTask),
    }
  })
}

const duplicateTemplateTaskRecursive = (task: TemplateTask): TemplateTask => ({
  ...task,
  id: generateId(),
  completed: false,
  completedAt: undefined,
  timer: cloneTemplateTimerConfiguration(task.timer),
  createdAt: new Date().toISOString(),
  folderId: task.folderId,
  children: task.children.map(duplicateTemplateTaskRecursive),
})

const syncTemplateCompletionState = (tasks: TemplateTask[]): TemplateTask[] => {
  return tasks.map(task => {
    const children = syncTemplateCompletionState(task.children)

    if (children.length === 0) {
      return { ...task, children }
    }

    const allChildrenComplete = children.every(child => child.completed)

    return {
      ...task,
      children,
      completed: allChildrenComplete,
      completedAt: allChildrenComplete
        ? task.completedAt ?? new Date().toISOString()
        : undefined,
    }
  })
}

const collectTemplateTaskIds = (task: TemplateTask): string[] => [
  task.id,
  ...task.children.flatMap(collectTemplateTaskIds),
]

const insertTemplateTaskAfter = (
  tasks: TemplateTask[],
  targetId: string,
  newTask: TemplateTask
): TemplateTask[] => {
  const nextTasks: TemplateTask[] = []

  for (const task of tasks) {
    if (task.id === targetId) {
      nextTasks.push(task, newTask)
      continue
    }

    nextTasks.push({
      ...task,
      children: insertTemplateTaskAfter(task.children, targetId, newTask),
    })
  }

  return nextTasks
}

// Helper to get siblings of a task
const getSiblings = (tasks: Task[], taskId: string): Task[] => {
  for (const task of tasks) {
    const childIndex = task.children.findIndex(c => c.id === taskId)
    if (childIndex !== -1) return task.children
    const found = getSiblings(task.children, taskId)
    if (found.length > 0) return found
  }
  return tasks.some(t => t.id === taskId) ? tasks : []
}

// Helper to check if all children are complete
const areAllChildrenComplete = (task: Task): boolean => {
  if (task.children.length === 0) return task.completed
  return task.children.every(child => areAllChildrenComplete(child))
}

// Helper to check if task or any descendant has an active timer
const hasActiveTimer = (task: Task): boolean => {
  if (task.timer?.isRunning) return true
  return task.children.some(child => hasActiveTimer(child))
}

// Helper to check if task can be completed (all children must be complete)
const canCompleteTask = (task: Task): boolean => {
  if (task.children.length === 0) return true
  return task.children.every(child => child.completed)
}

// Helper to check if task can be deleted (no active timers in hierarchy)
const canDeleteTask = (task: Task): boolean => {
  return !hasActiveTimer(task)
}

// Helper to get task depth in hierarchy
const getTaskDepth = (tasks: Task[], taskId: string, currentDepth: number = 0): number => {
  for (const task of tasks) {
    if (task.id === taskId) return currentDepth
    const found = getTaskDepth(task.children, taskId, currentDepth + 1)
    if (found !== -1) return found
  }
  return -1
}

// Helper to find all tasks with exceeded timers in a branch (for penalty calculation)
const findExceededTimersInBranch = (task: Task): Task[] => {
  const exceeded: Task[] = []
  if (task.timer?.isExpired && !task.completed) {
    exceeded.push(task)
  }
  for (const child of task.children) {
    exceeded.push(...findExceededTimersInBranch(child))
  }
  return exceeded
}

// Helper to get the deepest exceeded task in a branch (for penalty deduplication)
const getDeepestExceededTask = (tasks: Task[]): Task | null => {
  if (tasks.length === 0) return null
  // Sort by depth (most children = deeper), return the deepest one
  return tasks.reduce((deepest, current) => {
    const currentChildCount = countAllChildrenRecursive(current)
    const deepestChildCount = countAllChildrenRecursive(deepest)
    // The one with fewer children is deeper in hierarchy (more nested)
    return currentChildCount < deepestChildCount ? current : deepest
  })
}

const countAllChildrenRecursive = (task: Task): number => {
  return task.children.reduce((acc, child) => acc + 1 + countAllChildrenRecursive(child), 0)
}

// Helper to calculate progress
export const calculateProgress = (tasks: Task[]): { total: number; completed: number } => {
  let total = 0
  let completed = 0
  
  const countTasks = (taskList: Task[]) => {
    for (const task of taskList) {
      total++
      if (task.completed) completed++
      countTasks(task.children)
    }
  }
  
  countTasks(tasks)
  return { total, completed }
}

export const calculateEffectiveTaskProgress = (tasks: Task[]): { total: number; completed: number } => {
  let total = 0
  let completed = 0

  const countItems = (taskList: Task[]) => {
    for (const task of taskList) {
      if (task.children.length > 0) {
        countItems(task.children)
      } else {
        total += 1
        if (task.completed) completed += 1
      }
    }
  }

  countItems(tasks)
  return { total, completed }
}

export const calculateCategoryTaskProgress = (
  tasks: Task[],
  category: DailyTaskCategory
): { total: number; completed: number } =>
  calculateEffectiveTaskProgress(tasks.filter(task => task.category === category))

const cloneTemplateTaskToDailyTask = (
  templateTask: TemplateTask,
  category: DailyTaskCategory,
  parentId: string | null,
  order: number
): Task => {
  const newId = generateId()
  const templateTimerSetup =
    templateTask.timer
      ? cloneTimerConfiguration(templateTask.timer)
      : templateTask.duration && templateTask.duration > 0
        ? {
            duration: templateTask.duration * 60,
            isRunning: false,
            isExpired: false,
          }
        : undefined

  return {
    id: newId,
    title: templateTask.title,
    description: '',
    completed: templateTask.completed,
    category,
    children: templateTask.children.map((child, childIndex) =>
      cloneTemplateTaskToDailyTask(child, category, newId, childIndex)
    ),
    parentId,
    createdAt: new Date().toISOString(),
    completedAt: templateTask.completed ? templateTask.completedAt : undefined,
    order,
    timer: templateTimerSetup,
  }
}

export const calculateParentTaskProgress = (tasks: Task[]): { total: number; completed: number } => ({
  total: tasks.length,
  completed: tasks.filter(task => task.completed).length,
})

export const calculateSubtaskProgress = (tasks: Task[]): { total: number; completed: number } => {
  let total = 0
  let completed = 0

  const countSubtasks = (taskList: Task[]) => {
    for (const task of taskList) {
      for (const child of task.children) {
        total++
        if (child.completed) completed++
        countSubtasks([child])
      }
    }
  }

  countSubtasks(tasks)
  return { total, completed }
}

export const calculateChildTimerDuration = (task: Task): number => {
  return task.children.reduce((total, child) => total + (child.timer?.duration ?? 0), 0)
}

const reorderSiblingTasks = (
  tasks: Task[],
  parentId: string | null,
  taskIds: string[]
): Task[] => {
  if (parentId === null) {
    const byId = new Map(tasks.map(task => [task.id, task]))
    const reordered = taskIds
      .map(id => byId.get(id))
      .filter((task): task is Task => task !== undefined)
    const remaining = tasks.filter(task => !taskIds.includes(task.id))

    return [...reordered, ...remaining].map((task, index) => ({
      ...task,
      order: index,
    }))
  }

  return tasks.map(task => {
    if (task.id === parentId) {
      const byId = new Map(task.children.map(child => [child.id, child]))
      const reorderedChildren = taskIds
        .map(id => byId.get(id))
        .filter((child): child is Task => child !== undefined)
      const remainingChildren = task.children.filter(child => !taskIds.includes(child.id))

      return {
        ...task,
        children: [...reorderedChildren, ...remainingChildren].map((child, index) => ({
          ...child,
          order: index,
        })),
      }
    }

    return {
      ...task,
      children: reorderSiblingTasks(task.children, parentId, taskIds),
    }
  })
}

// Initial state
const initialState: AppState = {
  dailyRecords: {},
  currentDate: getToday(),
  selectedDate: getToday(),
  calendarView: 'month',
  ongoingTasks: [],
  templateTasks: [],
  folders: [],
  gamification: {
    coins: 0,
    enabled: true,
    nifflerActive: false,
    activeNifflers: []
  },
  tracking: {
    completions: [],
    dailyStats: {}
  },
  settings: {
    theme: 'system',
    celebrationEffects: true,
    gamificationEnabled: true,
    sharingMode: 'private',
    sharedWith: []
  },
  sidebarOpen: true,
  activeTab: 'daily',
  isSyncing: false
}

type StoreState = AppState & 
  TaskActions & 
  TemplateTaskActions &
  OngoingTaskActions & 
  FolderActions & 
  GamificationActions & 
  CalendarActions & 
  SettingsActions & 
  TrackingActions & {
    getOrCreateDailyRecord: (date: string) => DailyRecord
    hydrate: (state: Partial<AppState>) => void
    canCompleteTask: (taskId: string, date: string) => boolean
    canDeleteTask: (taskId: string, date: string) => boolean
    isTaskLocked: (taskId: string, date: string) => boolean
  }

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      ...initialState,

      // Get or create daily record
      getOrCreateDailyRecord: (date: string) => {
        const state = get()
        if (state.dailyRecords[date]) {
          return normalizeDailyRecord(state.dailyRecords[date])
        }
        const newRecord: DailyRecord = {
          id: generateId(),
          date,
          tasks: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
        set(state => ({
          dailyRecords: { ...state.dailyRecords, [date]: normalizeDailyRecord(newRecord) }
        }))
        return normalizeDailyRecord(newRecord)
      },

      // Hydrate state from external source
      hydrate: (newState: Partial<AppState>) => {
        set(state => ({ ...state, ...newState }))
      },

      // Task Actions
      addTask: (parentId, date, taskData = {}) => {
        const record = get().getOrCreateDailyRecord(date)
        const parentTask = parentId ? findTask(record.tasks, parentId) : null
        const siblings = parentId 
          ? parentTask?.children || []
          : record.tasks
        
        const newTask: Task = {
          id: generateId(),
          title: taskData.title || 'New Task',
          description: taskData.description || '',
          completed: false,
          category: taskData.category || parentTask?.category || DEFAULT_DAILY_TASK_CATEGORY,
          children: [],
          parentId,
          createdAt: new Date().toISOString(),
          order: siblings.length,
          ...taskData
        }

        set(state => ({
          dailyRecords: {
            ...state.dailyRecords,
            [date]: {
              ...record,
              tasks: syncTaskCompletionState(addTaskToParent(record.tasks, parentId, newTask)),
              updatedAt: new Date().toISOString()
            }
          }
        }))

        return newTask
      },

      updateTask: (taskId, date, updates) => {
        const record = get().dailyRecords[date]
        if (!record) return

        set(state => ({
          dailyRecords: {
            ...state.dailyRecords,
            [date]: {
              ...record,
              tasks: syncTaskCompletionState(updateTaskInTree(record.tasks, taskId, updates)),
              updatedAt: new Date().toISOString()
            }
          }
        }))
      },

      deleteTask: (taskId, date) => {
        const record = get().dailyRecords[date]
        if (!record) return

        const task = findTask(record.tasks, taskId)
        if (!task) return

        // Check if task is locked (has active timer in hierarchy)
        if (hasActiveTimer(task)) {
          console.warn('Cannot delete task with active timer')
          return
        }

        set(state => ({
          dailyRecords: {
            ...state.dailyRecords,
            [date]: {
              ...record,
              tasks: syncTaskCompletionState(removeTask(record.tasks, taskId)),
              updatedAt: new Date().toISOString()
            }
          }
        }))
      },

      duplicateTask: (taskId, date) => {
        const record = get().dailyRecords[date]
        if (!record) return

        const task = findTask(record.tasks, taskId)
        if (!task) return

        const duplicated = duplicateTaskRecursive(task, task.parentId)
        
        set(state => ({
          dailyRecords: {
            ...state.dailyRecords,
            [date]: {
              ...record,
              tasks: syncTaskCompletionState(addTaskToParent(record.tasks, task.parentId, duplicated)),
              updatedAt: new Date().toISOString()
            }
          }
        }))
      },

      toggleTaskComplete: (taskId, date) => {
        const record = get().dailyRecords[date]
        if (!record) return

        const task = findTask(record.tasks, taskId)
        if (!task) return

        const newCompleted = !task.completed
        const now = new Date().toISOString()

        if (newCompleted && task.children.length > 0 && !canCompleteTask(task)) {
          return
        }

        // Handle contribution to ongoing task
        const contributionApplied =
          newCompleted && task.ongoingTaskId && task.contributionValue && !task.contributionApplied

        // Handle gamification
        if (newCompleted && task.timer?.isRunning && task.timer.startedAt && get().settings.gamificationEnabled) {
          const timerStart = new Date(task.timer.startedAt).getTime()
          const timerEnd = timerStart + (task.timer.duration * 1000)
          const nowTime = Date.now()
          
          if (nowTime <= timerEnd) {
            // Completed before timer ended - gain coins
            const minutesSaved = Math.floor((timerEnd - nowTime) / 60000)
            get().addCoins(minutesSaved)
            get().catchNiffler(taskId)
          } else {
            // Completed after timer - already losing coins
            get().catchNiffler(taskId)
          }
        }

        set(state => ({
          dailyRecords: {
            ...state.dailyRecords,
            [date]: {
              ...record,
              tasks: syncTaskCompletionState(
                updateTaskInTree(record.tasks, taskId, {
                  completed: newCompleted,
                  completedAt: newCompleted ? now : undefined,
                  contributionApplied: contributionApplied ? true : task.contributionApplied,
                })
              ),
              updatedAt: now
            }
          }
        }))
      },

      moveTask: (taskId, newParentId, date, newIndex) => {
        const record = get().dailyRecords[date]
        if (!record) return

        const task = findTask(record.tasks, taskId)
        if (!task) return

        // Prevent moving to own children
        const isDescendant = (parent: Task, childId: string): boolean => {
          if (parent.id === childId) return true
          return parent.children.some(c => isDescendant(c, childId))
        }
        if (newParentId && isDescendant(task, newParentId)) return

        // Remove from current position
        let newTasks = removeTask(record.tasks, taskId)
        
        // Update parent reference
        const newParent = newParentId ? findTask(newTasks, newParentId) : null
        const movedTask = {
          ...task,
          parentId: newParentId,
          category: newParent?.category ?? task.category,
        }
        
        // Add to new position
        newTasks = addTaskToParent(newTasks, newParentId, movedTask)

        set(state => ({
          dailyRecords: {
            ...state.dailyRecords,
            [date]: {
              ...record,
              tasks: syncTaskCompletionState(newTasks),
              updatedAt: new Date().toISOString()
            }
          }
        }))
      },

      indentTask: (taskId, date) => {
        const record = get().dailyRecords[date]
        if (!record) return

        const task = findTask(record.tasks, taskId)
        if (!task) return

        const siblings = getSiblings(record.tasks, taskId)
        const taskIndex = siblings.findIndex(s => s.id === taskId)
        
        // Can't indent if first child or no siblings
        if (taskIndex <= 0) return

        const newParent = siblings[taskIndex - 1]
        get().moveTask(taskId, newParent.id, date)
      },

      outdentTask: (taskId, date) => {
        const record = get().dailyRecords[date]
        if (!record) return

        const task = findTask(record.tasks, taskId)
        if (!task || !task.parentId) return

        const parent = findTask(record.tasks, task.parentId)
        if (!parent) return

        get().moveTask(taskId, parent.parentId, date)
      },

      reorderTasks: (parentId, date, taskIds) => {
        const record = get().dailyRecords[date]
        if (!record) return

        set(state => ({
          dailyRecords: {
            ...state.dailyRecords,
            [date]: {
              ...record,
              tasks: syncTaskCompletionState(
                reorderSiblingTasks(record.tasks, parentId, taskIds)
              ),
              updatedAt: new Date().toISOString()
            }
          }
        }))
      },

      startTimer: (taskId, date, durationMinutes) => {
        const record = get().dailyRecords[date]
        if (!record) return

        const task = findTask(record.tasks, taskId)
        if (!task || task.timer?.isRunning) return

        const timer = {
          duration: durationMinutes * 60,
          startedAt: new Date().toISOString(),
          isRunning: true,
          isExpired: false
        }

        set(state => ({
          dailyRecords: {
            ...state.dailyRecords,
            [date]: {
              ...record,
              tasks: syncTaskCompletionState(updateTaskInTree(record.tasks, taskId, { timer })),
              updatedAt: new Date().toISOString()
            }
          }
        }))

        // Spawn niffler if gamification enabled
        if (get().settings.gamificationEnabled) {
          get().spawnNiffler(taskId)
        }
      },

      addTaskFromTemplate: (date, category, templateTaskId, quantity = 1) => {
        const record = get().getOrCreateDailyRecord(date)
        const templateTask = findTemplateTask(get().templateTasks, templateTaskId)
        if (!templateTask) return
        const safeQuantity = Math.max(1, Math.floor(quantity))

        let nextTasks = record.tasks
        let siblingCount = record.tasks.filter(task => task.category === category).length

        for (let index = 0; index < safeQuantity; index += 1) {
          const newTask = cloneTemplateTaskToDailyTask(
            templateTask,
            category,
            null,
            siblingCount + index
          )
          nextTasks = addTaskToParent(nextTasks, null, newTask)
        }

        set(state => ({
          dailyRecords: {
            ...state.dailyRecords,
            [date]: {
              ...record,
              tasks: syncTaskCompletionState(nextTasks),
              updatedAt: new Date().toISOString(),
            }
          }
        }))
      },

      linkToOngoingTask: (taskId, date, ongoingTaskId, contributionValue) => {
        get().updateTask(taskId, date, {
          ongoingTaskId,
          contributionValue,
          contributionApplied: false
        })
      },

      unlinkFromOngoingTask: (taskId, date) => {
        get().updateTask(taskId, date, {
          ongoingTaskId: undefined,
          contributionValue: undefined,
          contributionApplied: false
        })
      },

      // Template Task Actions
      addTemplateTask: (parentId, taskData = {}) => {
        const newTask: TemplateTask = {
          id: generateId(),
          title: taskData.title || 'New Task',
          completed: false,
          children: [],
          duration: taskData.duration,
          timer: taskData.timer,
          createdAt: new Date().toISOString(),
          ...taskData,
        }

        set(state => ({
          templateTasks: syncTemplateCompletionState(
            addTemplateTaskToParent(state.templateTasks, parentId, newTask)
          ),
        }))

        return newTask
      },

      updateTemplateTask: (taskId, updates) => {
        set(state => ({
          templateTasks: syncTemplateCompletionState(
            updateTemplateTaskInTree(state.templateTasks, taskId, updates)
          ),
        }))
      },

      deleteTemplateTask: (taskId) => {
        const task = findTemplateTask(get().templateTasks, taskId)
        if (!task) return

        const taskIds = collectTemplateTaskIds(task)
        for (const id of taskIds) {
          get().catchNiffler(id)
        }

        set(state => ({
          templateTasks: syncTemplateCompletionState(
            removeTemplateTask(state.templateTasks, taskId)
          ),
        }))
      },

      duplicateTemplateTask: (taskId) => {
        const task = findTemplateTask(get().templateTasks, taskId)
        if (!task) return

        const duplicated = duplicateTemplateTaskRecursive(task)
        const parent = findTemplateParentTask(get().templateTasks, taskId)
        set(state => ({
          templateTasks: syncTemplateCompletionState(parent
            ? updateTemplateTaskInTree(state.templateTasks, parent.id, {
                children: insertTemplateTaskAfter(parent.children, taskId, duplicated),
              })
            : insertTemplateTaskAfter(state.templateTasks, taskId, duplicated)
          ),
        }))
      },

      toggleTemplateTaskComplete: (taskId) => {
        const task = findTemplateTask(get().templateTasks, taskId)
        if (!task) return

        const newCompleted = !task.completed
        const now = new Date().toISOString()
        if (newCompleted && task.children.length > 0 && !task.children.every(child => child.completed)) {
          return
        }

        if (newCompleted && task.timer?.isRunning && get().settings.gamificationEnabled) {
          get().catchNiffler(taskId)
        }

        set(state => ({
          templateTasks: syncTemplateCompletionState(
            updateTemplateTaskInTree(state.templateTasks, taskId, {
              completed: newCompleted,
              completedAt: newCompleted ? now : undefined,
              timer: newCompleted && task.timer
                ? { ...task.timer, isRunning: false, completedAt: now }
                : task.timer,
            })
          ),
        }))
      },

      setTemplateTimer: (taskId, durationMinutes) => {
        const task = findTemplateTask(get().templateTasks, taskId)
        if (!task) return
        if (task.timer?.isRunning) return

        const safeDurationMinutes = durationMinutes ?? task.duration
        if (!safeDurationMinutes || safeDurationMinutes <= 0) return

        get().updateTemplateTask(taskId, {
          duration: safeDurationMinutes,
          timer: {
            duration: safeDurationMinutes * 60,
            isRunning: false,
            isExpired: false,
          },
        })
      },

      startTemplateTimer: (taskId, durationMinutes) => {
        const task = findTemplateTask(get().templateTasks, taskId)
        if (!task) return

        const safeDurationMinutes =
          durationMinutes ?? task.duration ?? (task.timer ? Math.max(1, Math.round(task.timer.duration / 60)) : undefined)
        if (!safeDurationMinutes || safeDurationMinutes <= 0) return
        if (task.timer?.isRunning) return

        get().updateTemplateTask(taskId, {
          duration: safeDurationMinutes,
          timer: {
            duration: safeDurationMinutes * 60,
            startedAt: new Date().toISOString(),
            isRunning: true,
            isExpired: false,
          },
        })

        if (get().settings.gamificationEnabled) {
          get().spawnNiffler(taskId)
        }
      },

      // Ongoing Task Actions
      addOngoingTask: (taskData) => {
        const newTask: OngoingTask = {
          id: generateId(),
          title: taskData.title || 'New Goal',
          description: taskData.description || '',
          targetValue: taskData.targetValue || 100,
          currentValue: taskData.currentValue || 0,
          unit: taskData.unit || 'tasks',
          startDate: taskData.startDate || getToday(),
          endDate: taskData.endDate,
          completed: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          ...taskData
        }

        set(state => ({
          ongoingTasks: [...state.ongoingTasks, newTask]
        }))

        return newTask
      },

      updateOngoingTask: (taskId, updates) => {
        set(state => ({
          ongoingTasks: state.ongoingTasks.map(task =>
            task.id === taskId 
              ? { ...task, ...updates, updatedAt: new Date().toISOString() }
              : task
          )
        }))
      },

      deleteOngoingTask: (taskId) => {
        set(state => ({
          ongoingTasks: state.ongoingTasks.filter(task => task.id !== taskId)
        }))
      },

      contributeToOngoingTask: (taskId, value) => {
        const task = get().ongoingTasks.find(t => t.id === taskId)
        if (!task) return

        const newValue = task.currentValue + value
        const completed = newValue >= task.targetValue

        set(state => ({
          ongoingTasks: state.ongoingTasks.map(t =>
            t.id === taskId 
              ? { 
                  ...t, 
                  currentValue: newValue,
                  completed,
                  completedAt: completed ? new Date().toISOString() : undefined,
                  updatedAt: new Date().toISOString()
                }
              : t
          )
        }))
      },

      toggleOngoingTaskComplete: (taskId) => {
        const task = get().ongoingTasks.find(t => t.id === taskId)
        if (!task) return

        set(state => ({
          ongoingTasks: state.ongoingTasks.map(t =>
            t.id === taskId 
              ? { 
                  ...t, 
                  completed: !t.completed,
                  completedAt: !t.completed ? new Date().toISOString() : undefined,
                  updatedAt: new Date().toISOString()
                }
              : t
          )
        }))
      },

      // Folder Actions
      addFolder: (folderData) => {
        const newFolder: Folder = {
          id: generateId(),
          name: folderData.name || 'New Folder',
          color: folderData.color,
          parentId: folderData.parentId || null,
          children: [],
          createdAt: new Date().toISOString(),
          type: folderData.type || 'mixed'
        }

        set(state => ({
          folders: [...state.folders, newFolder]
        }))

        return newFolder
      },

      updateFolder: (folderId, updates) => {
        set(state => ({
          folders: state.folders.map(folder =>
            folder.id === folderId ? { ...folder, ...updates } : folder
          )
        }))
      },

      deleteFolder: (folderId) => {
        set(state => ({
          folders: state.folders.filter(folder => folder.id !== folderId),
          templateTasks: normalizeTemplateTasks(
            state.templateTasks.map(task =>
              task.folderId === folderId ? { ...task, folderId: undefined } : task
            )
          ),
        }))
      },

      moveToFolder: (itemId, folderId, itemType) => {
        if (itemType === 'daily') {
          set(state => ({
            dailyRecords: Object.fromEntries(
              Object.entries(state.dailyRecords).map(([date, record]) =>
                record.id === itemId 
                  ? [date, { ...record, folderId: folderId || undefined }]
                  : [date, record]
              )
            )
          }))
        } else if (itemType === 'ongoing') {
          set(state => ({
            ongoingTasks: state.ongoingTasks.map(task =>
              task.id === itemId 
                ? { ...task, folderId: folderId || undefined }
                : task
            )
          }))
        } else {
          set(state => ({
            templateTasks: normalizeTemplateTasks(
              updateTemplateTaskInTree(state.templateTasks, itemId, {
                folderId: folderId || undefined,
              })
            ),
          }))
        }
      },

      // Gamification Actions
      addCoins: (amount) => {
        set(state => ({
          gamification: {
            ...state.gamification,
            coins: state.gamification.coins + amount
          }
        }))
      },

      removeCoins: (amount) => {
        set(state => ({
          gamification: {
            ...state.gamification,
            coins: state.gamification.coins - amount
          }
        }))
      },

      toggleGamification: (enabled) => {
        set(state => ({
          gamification: {
            ...state.gamification,
            enabled
          },
          settings: {
            ...state.settings,
            gamificationEnabled: enabled
          }
        }))
      },

      spawnNiffler: (taskId) => {
        set(state => ({
          gamification: {
            ...state.gamification,
            nifflerActive: true,
            activeNifflers: [
              ...state.gamification.activeNifflers,
              {
                id: generateId(),
                taskId,
                coinsStolen: 0,
                caught: false
              }
            ]
          }
        }))
      },

      catchNiffler: (taskId) => {
        set(state => ({
          gamification: {
            ...state.gamification,
            activeNifflers: state.gamification.activeNifflers.filter(n => n.taskId !== taskId),
            nifflerActive: state.gamification.activeNifflers.filter(n => n.taskId !== taskId).length > 0
          }
        }))
      },

      nifflerEnters: (taskId) => {
        set(state => ({
          gamification: {
            ...state.gamification,
            activeNifflers: state.gamification.activeNifflers.map(n =>
              n.taskId === taskId 
                ? { ...n, enteredAt: new Date().toISOString() }
                : n
            )
          }
        }))
      },

      // Calendar Actions
      setSelectedDate: (date) => {
        set({ selectedDate: date })
        get().getOrCreateDailyRecord(date)
      },

      setCalendarView: (view) => {
        set({ calendarView: view })
      },

      navigateCalendar: (direction) => {
        const current = new Date(get().selectedDate)
        const view = get().calendarView
        
        const offset = direction === 'next' ? 1 : -1
        
        switch (view) {
          case 'day':
            current.setDate(current.getDate() + offset)
            break
          case 'week':
            current.setDate(current.getDate() + (offset * 7))
            break
          case 'month':
            current.setMonth(current.getMonth() + offset)
            break
          case 'year':
            current.setFullYear(current.getFullYear() + offset)
            break
        }
        
        const newDate = current.toISOString().split('T')[0]
        set({ selectedDate: newDate })
      },

      goToToday: () => {
        const today = getToday()
        set({ selectedDate: today, currentDate: today })
      },

      // Settings Actions
      updateSettings: (updates) => {
        set(state => ({
          settings: { ...state.settings, ...updates }
        }))
      },

      toggleTheme: () => {
        set(state => ({
          settings: {
            ...state.settings,
            theme: state.settings.theme === 'light' 
              ? 'dark' 
              : state.settings.theme === 'dark' 
                ? 'system' 
                : 'light'
          }
        }))
      },

      toggleCelebrations: () => {
        set(state => ({
          settings: {
            ...state.settings,
            celebrationEffects: !state.settings.celebrationEffects
          }
        }))
      }
    }),
    {
      name: 'productivity-app-storage',
      storage: createJSONStorage(() => localStorage),
      merge: (persistedState, currentState) => {
        const typedPersistedState = persistedState as Partial<AppState> | undefined

        return {
          ...currentState,
          ...typedPersistedState,
          dailyRecords: normalizeDailyRecords(typedPersistedState?.dailyRecords ?? currentState.dailyRecords),
          templateTasks: normalizeTemplateTasks(typedPersistedState?.templateTasks ?? currentState.templateTasks),
        }
      },
      partialize: (state) => ({
        dailyRecords: state.dailyRecords,
        ongoingTasks: state.ongoingTasks,
        templateTasks: state.templateTasks,
        folders: state.folders,
        gamification: state.gamification,
        settings: state.settings
      })
    }
  )
)

// Selector hooks for better performance
export const useDailyRecord = (date: string) => 
  useStore(state => state.dailyRecords[date])

export const useOngoingTasks = () => 
  useStore(state => state.ongoingTasks)

export const useTemplateTasks = () =>
  useStore(state => state.templateTasks)

export const useGamification = () => 
  useStore(state => state.gamification)

export const useSettings = () => 
  useStore(state => state.settings)
