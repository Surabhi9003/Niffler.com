"use client"

import { useState, useMemo } from "react"
import {
  DndContext,
  DragOverlay,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
} from "@dnd-kit/core"
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { Plus, ListTodo, Eye, EyeOff } from "lucide-react"
import { Task } from "@/lib/types"
import { useStore, calculateParentTaskProgress, calculateSubtaskProgress } from "@/lib/store"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { TaskItem } from "./task-item"
import { CelebrationEffects } from "../effects/celebration-effects"
import { cn } from "@/lib/utils"

interface TaskListProps {
  date: string
}

export function TaskList({ date }: TaskListProps) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const [showCompleted, setShowCompleted] = useState(true)
  const [celebrationType, setCelebrationType] = useState<'small' | 'medium' | 'large' | null>(null)

  const dailyRecord = useStore(state => state.dailyRecords[date])
  const { addTask, moveTask, reorderTasks, getOrCreateDailyRecord } = useStore()
  const celebrationEffects = useStore(state => state.settings.celebrationEffects)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // Ensure record exists
  if (!dailyRecord) {
    getOrCreateDailyRecord(date)
  }

  const tasks = dailyRecord?.tasks || []
  const parentProgress = calculateParentTaskProgress(tasks)
  const subtaskProgress = calculateSubtaskProgress(tasks)
  const progressPercent = subtaskProgress.total > 0 ? (subtaskProgress.completed / subtaskProgress.total) * 100 : 0

  const visibleTasks = useMemo(() => {
    if (showCompleted) return tasks
    return tasks.filter(t => !t.completed)
  }, [tasks, showCompleted])

  const getAllTaskIds = (taskList: Task[]): string[] => {
    return taskList.flatMap(task => [task.id, ...getAllTaskIds(task.children)])
  }

  const taskIds = useMemo(() => getAllTaskIds(tasks), [tasks])

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    setActiveId(null)

    if (!over || active.id === over.id) return

    // Find tasks
    const findTaskById = (id: string, taskList: Task[]): Task | null => {
      for (const task of taskList) {
        if (task.id === id) return task
        const found = findTaskById(id, task.children)
        if (found) return found
      }
      return null
    }

    const activeTask = findTaskById(active.id as string, tasks)
    const overTask = findTaskById(over.id as string, tasks)

    if (!activeTask || !overTask) return

    // Same parent - reorder
    if (activeTask.parentId === overTask.parentId) {
      const siblings = activeTask.parentId 
        ? findTaskById(activeTask.parentId, tasks)?.children || []
        : tasks
      
      const oldIndex = siblings.findIndex(t => t.id === active.id)
      const newIndex = siblings.findIndex(t => t.id === over.id)
      
      if (oldIndex !== -1 && newIndex !== -1) {
        const newOrder = [...siblings.map(t => t.id)]
        newOrder.splice(oldIndex, 1)
        newOrder.splice(newIndex, 0, active.id as string)
        reorderTasks(activeTask.parentId, date, newOrder)
      }
    } else {
      // Different parent - move task
      moveTask(active.id as string, overTask.parentId, date)
    }
  }

  const handleAddTask = () => {
    addTask(null, date, { title: 'New task' })
  }

  const handleTriggerCelebration = (intensity: 'small' | 'medium' | 'large') => {
    if (celebrationEffects) {
      setCelebrationType(intensity)
      setTimeout(() => setCelebrationType(null), 3000)
    }
  }

  const findActiveTask = (id: string): Task | null => {
    const find = (taskList: Task[]): Task | null => {
      for (const task of taskList) {
        if (task.id === id) return task
        const found = find(task.children)
        if (found) return found
      }
      return null
    }
    return find(tasks)
  }

  const activeTask = activeId ? findActiveTask(activeId) : null

  return (
    <div className="space-y-4">
      {/* Header with progress */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ListTodo className="h-5 w-5 text-primary" />
          <div>
            <h3 className="font-semibold text-foreground">Tasks</h3>
            <p className="text-xs text-muted-foreground">
              {parentProgress.completed}/{parentProgress.total} tasks completed
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowCompleted(!showCompleted)}
            className="text-muted-foreground"
          >
            {showCompleted ? (
              <Eye className="h-4 w-4 mr-1" />
            ) : (
              <EyeOff className="h-4 w-4 mr-1" />
            )}
            {showCompleted ? 'Hide' : 'Show'} completed
          </Button>
        </div>
      </div>

      {/* Overall progress */}
      <div className="space-y-1">
        <Progress value={progressPercent} className="h-2" />
        <p className="text-xs text-right text-muted-foreground">
          {subtaskProgress.total > 0
            ? `${subtaskProgress.completed}/${subtaskProgress.total} subtasks • ${Math.round(progressPercent)}% complete`
            : "No subtasks to track yet"}
        </p>
      </div>

      {/* Task list */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          <div className="space-y-1">
            {visibleTasks.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <ListTodo className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p className="text-sm">No tasks yet</p>
                <p className="text-xs">Add your first task to get started</p>
              </div>
            ) : (
              visibleTasks
                .sort((a, b) => a.order - b.order)
                .map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    date={date}
                    depth={0}
                    onTriggerCelebration={handleTriggerCelebration}
                  />
                ))
            )}
          </div>
        </SortableContext>

        <DragOverlay>
          {activeTask && (
            <div className="bg-card border border-border rounded-lg p-2 shadow-lg opacity-90">
              <span className="text-sm">{activeTask.title}</span>
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {/* Add task button */}
      <Button
        variant="outline"
        onClick={handleAddTask}
        className={cn(
          "w-full border-dashed hover:border-primary hover:bg-primary/5",
          "transition-colors"
        )}
      >
        <Plus className="h-4 w-4 mr-2" />
        Add Task
      </Button>

      {/* Celebration effects */}
      {celebrationType && <CelebrationEffects type={celebrationType} />}
    </div>
  )
}
