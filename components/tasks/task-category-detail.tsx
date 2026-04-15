"use client"

import { useMemo, useState } from "react"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { DailyTaskCategory, Task, TemplateTask } from "@/lib/types"
import { cn } from "@/lib/utils"
import { useStore } from "@/lib/store"
import { TaskItem } from "./task-item"
import { TaskCategoryAddMenu } from "./task-category-add-menu"
import { CelebrationEffects } from "../effects/celebration-effects"

interface TaskCategoryDetailProps {
  title: string
  shortTitle?: string
  category: DailyTaskCategory
  date: string
  allTasks: Task[]
  tasks: Task[]
  templates: TemplateTask[]
  completed: number
  total: number
  onBack: () => void
  onAddManual: () => void
  onAddFromTemplate: (templateTaskId: string, quantity: number) => void
}

export function TaskCategoryDetail({
  title,
  shortTitle,
  category,
  date,
  allTasks,
  tasks,
  templates,
  completed,
  total,
  onBack,
  onAddManual,
  onAddFromTemplate,
}: TaskCategoryDetailProps) {
  const [celebrationType, setCelebrationType] = useState<'small' | 'medium' | 'large' | null>(null)
  const { reorderTasks } = useStore()
  const celebrationEffects = useStore(state => state.settings.celebrationEffects)
  const accentBorderClassName =
    category === "priority-today"
      ? "border-red-300/80 dark:border-red-700/50"
      : category === "priority-scheduled"
        ? "border-violet-300/80 dark:border-violet-700/50"
        : category === "admin"
          ? "border-emerald-300/80 dark:border-emerald-700/50"
          : "border-amber-300/80 dark:border-amber-700/50"

  const percent = total > 0 ? (completed / total) * 100 : 0

  const sortedTasks = useMemo(() => {
    const byOrder = tasks.slice().sort((a, b) => a.order - b.order)
    const pending = byOrder.filter(task => !task.completed)
    const completedTasks = byOrder.filter(task => task.completed)
    return [...pending, ...completedTasks]
  },
    [tasks]
  )

  const rootTasks = useMemo(
    () => allTasks.filter(task => task.parentId === null).slice().sort((a, b) => a.order - b.order),
    [allTasks]
  )

  const pendingCategoryTasks = useMemo(
    () => sortedTasks.filter(task => !task.completed),
    [sortedTasks]
  )

  const completedCategoryTasks = useMemo(
    () => sortedTasks.filter(task => task.completed),
    [sortedTasks]
  )

  const moveParentTask = (taskId: string, direction: "up" | "down") => {
    const activeTask = tasks.find(task => task.id === taskId)
    if (!activeTask) return

    const activeGroup = activeTask.completed ? completedCategoryTasks : pendingCategoryTasks
    const activeIndex = activeGroup.findIndex(task => task.id === taskId)
    if (activeIndex === -1) return

    const targetIndex = direction === "up" ? activeIndex - 1 : activeIndex + 1
    if (targetIndex < 0 || targetIndex >= activeGroup.length) return

    const reorderedGroup = activeGroup.map(task => task.id)
    ;[reorderedGroup[activeIndex], reorderedGroup[targetIndex]] = [
      reorderedGroup[targetIndex],
      reorderedGroup[activeIndex],
    ]

    const nextCategoryOrderIds = activeTask.completed
      ? [...pendingCategoryTasks.map(task => task.id), ...reorderedGroup]
      : [...reorderedGroup, ...completedCategoryTasks.map(task => task.id)]

    const nextRootIds = [...rootTasks.map(task => task.id)]
    const categoryPositions = rootTasks.reduce<number[]>((positions, task, index) => {
      if (task.category === category) {
        positions.push(index)
      }
      return positions
    }, [])

    categoryPositions.forEach((position, index) => {
      nextRootIds[position] = nextCategoryOrderIds[index]
    })

    reorderTasks(null, date, nextRootIds)
  }

  const handleTriggerCelebration = (intensity: 'small' | 'medium' | 'large') => {
    if (celebrationEffects) {
      setCelebrationType(intensity)
      window.setTimeout(() => setCelebrationType(null), 3000)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft className="mr-1 h-4 w-4" />
            Back
          </Button>
          <div>
            <h3 className="font-semibold text-foreground">
              <span className={shortTitle ? "hidden sm:inline" : ""}>{title}</span>
              {shortTitle ? <span className="sm:hidden">{shortTitle}</span> : null}
            </h3>
            <p className="text-sm text-muted-foreground">
              {completed}/{total} progress items complete
            </p>
          </div>
        </div>

        <TaskCategoryAddMenu
          templates={templates}
          onAddManual={onAddManual}
          onAddFromTemplate={onAddFromTemplate}
        />
      </div>

      <div className="space-y-2 rounded-2xl border bg-card p-4 shadow-sm">
        <Progress value={percent} className="h-2.5" />
        <p className="text-right text-xs text-muted-foreground">
          {total > 0 ? `${Math.round(percent)}% complete` : "No progress items yet"}
        </p>
      </div>

      <div className="space-y-1">
        {sortedTasks.length > 0 ? (
          sortedTasks.map((task) => {
            const activeGroup = task.completed ? completedCategoryTasks : pendingCategoryTasks
            const taskIndex = activeGroup.findIndex(item => item.id === task.id)

            return (
              <div
                key={task.id}
                className={cn(
                  "rounded-2xl border bg-card/70 px-2 py-1 shadow-sm",
                  accentBorderClassName
                )}
              >
                <TaskItem
                  task={task}
                  date={date}
                  depth={0}
                  canMoveUp={taskIndex > 0}
                  canMoveDown={taskIndex < activeGroup.length - 1}
                  onMoveUp={() => moveParentTask(task.id, "up")}
                  onMoveDown={() => moveParentTask(task.id, "down")}
                  onTriggerCelebration={handleTriggerCelebration}
                />
              </div>
            )
          })
        ) : (
          <div className="rounded-2xl border border-dashed p-8 text-center text-muted-foreground">
            No parent tasks in this category yet
          </div>
        )}
      </div>

      {celebrationType ? <CelebrationEffects type={celebrationType} /> : null}
    </div>
  )
}
