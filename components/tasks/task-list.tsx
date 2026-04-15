"use client"

import { useMemo, useState } from "react"
import { DailyTaskCategory } from "@/lib/types"
import {
  DAILY_TASK_CATEGORIES,
  calculateCategoryTaskProgress,
  calculateEffectiveTaskProgress,
  useStore,
  useTemplateTasks,
} from "@/lib/store"
import { DailyTaskProgressSummary } from "./daily-task-progress-summary"
import { TaskCategoryCard } from "./task-category-card"
import { TaskCategoryDetail } from "./task-category-detail"

interface TaskListProps {
  date: string
}

const CATEGORY_FILL_CLASSES: Record<DailyTaskCategory, string> = {
  "priority-today": "bg-red-200/70 dark:bg-red-500/20",
  "priority-scheduled": "bg-violet-200/70 dark:bg-violet-500/20",
  admin: "bg-emerald-200/70 dark:bg-emerald-500/20",
  fun: "bg-amber-200/70 dark:bg-amber-500/20",
}

const CATEGORY_BORDER_CLASSES: Record<DailyTaskCategory, string> = {
  "priority-today": "border-red-300/80 dark:border-red-700/50",
  "priority-scheduled": "border-violet-300/80 dark:border-violet-700/50",
  admin: "border-emerald-300/80 dark:border-emerald-700/50",
  fun: "border-amber-300/80 dark:border-amber-700/50",
}

export function TaskList({ date }: TaskListProps) {
  const [selectedCategory, setSelectedCategory] = useState<DailyTaskCategory | null>(null)

  const dailyRecord = useStore(state => state.dailyRecords[date])
  const templates = useTemplateTasks()
  const { addTask, addTaskFromTemplate, getOrCreateDailyRecord } = useStore()

  if (!dailyRecord) {
    getOrCreateDailyRecord(date)
  }

  const tasks = dailyRecord?.tasks || []

  const overallProgress = useMemo(
    () => calculateEffectiveTaskProgress(tasks),
    [tasks]
  )

  const categoryData = useMemo(
    () =>
      DAILY_TASK_CATEGORIES.map((category) => ({
        ...category,
        tasks: tasks.filter((task) => task.category === category.id),
        progress: calculateCategoryTaskProgress(tasks, category.id),
      })),
    [tasks]
  )

  if (selectedCategory) {
    const activeCategory = categoryData.find(category => category.id === selectedCategory)
    if (activeCategory) {
      return (
        <TaskCategoryDetail
          title={activeCategory.label}
          shortTitle={activeCategory.id === "priority-scheduled" ? "Scheduled" : undefined}
          category={activeCategory.id}
          date={date}
          allTasks={tasks}
          tasks={activeCategory.tasks}
          templates={templates}
          completed={activeCategory.progress.completed}
          total={activeCategory.progress.total}
          onBack={() => setSelectedCategory(null)}
          onAddManual={() => addTask(null, date, { title: "New task", category: activeCategory.id })}
          onAddFromTemplate={(templateTaskId, quantity) =>
            addTaskFromTemplate(date, activeCategory.id, templateTaskId, quantity)
          }
        />
      )
    }
  }

  return (
    <div className="space-y-4">
      <DailyTaskProgressSummary
        completed={overallProgress.completed}
        total={overallProgress.total}
      />

      <div className="grid gap-4 md:grid-cols-2">
        {categoryData.map((category) => (
          <TaskCategoryCard
            key={category.id}
            title={category.label}
            shortTitle={category.id === "priority-scheduled" ? "Scheduled" : undefined}
            tasks={category.tasks}
            completed={category.progress.completed}
            total={category.progress.total}
            fillClassName={CATEGORY_FILL_CLASSES[category.id]}
            accentBorderClassName={CATEGORY_BORDER_CLASSES[category.id]}
            templates={templates}
            onOpen={() => setSelectedCategory(category.id)}
            onAddManual={() => addTask(null, date, { title: "New task", category: category.id })}
            onAddFromTemplate={(templateTaskId, quantity) =>
              addTaskFromTemplate(date, category.id, templateTaskId, quantity)
            }
          />
        ))}
      </div>
    </div>
  )
}
