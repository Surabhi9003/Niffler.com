"use client"

import { ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { Task, TemplateTask } from "@/lib/types"
import { TaskCategoryAddMenu } from "./task-category-add-menu"

interface TaskCategoryCardProps {
  title: string
  shortTitle?: string
  tasks: Task[]
  completed: number
  total: number
  fillClassName: string
  accentBorderClassName: string
  templates: TemplateTask[]
  onOpen: () => void
  onAddManual: () => void
  onAddFromTemplate: (templateTaskId: string, quantity: number) => void
}

export function TaskCategoryCard({
  title,
  shortTitle,
  tasks,
  completed,
  total,
  fillClassName,
  accentBorderClassName,
  templates,
  onOpen,
  onAddManual,
  onAddFromTemplate,
}: TaskCategoryCardProps) {
  const percent = total > 0 ? (completed / total) * 100 : 0
  const orderedTasks = tasks
    .slice()
    .sort((a, b) => {
      if (a.completed !== b.completed) {
        return Number(a.completed) - Number(b.completed)
      }

      return a.order - b.order
    })

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          onOpen()
        }
      }}
      className="group relative min-h-56 overflow-hidden rounded-2xl border bg-card p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
    >
      <div
        className={cn(
          "absolute inset-y-0 left-0 rounded-r-[2rem] opacity-90 transition-all duration-500 ease-out",
          fillClassName
        )}
        style={{ width: `${percent}%` }}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-transparent via-background/10 to-background/40" />

      <div className="relative z-10 flex h-full flex-col">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h4 className="truncate whitespace-nowrap text-base font-semibold text-foreground">
              <span className={shortTitle ? "hidden sm:inline" : ""}>{title}</span>
              {shortTitle ? <span className="sm:hidden">{shortTitle}</span> : null}
            </h4>
            <p className="text-xs text-muted-foreground">
              {completed}/{total} complete
            </p>
          </div>
          <TaskCategoryAddMenu
            templates={templates}
            onAddManual={onAddManual}
            onAddFromTemplate={onAddFromTemplate}
          />
        </div>

        <div className="mb-4 h-2 overflow-hidden rounded-full bg-background/70">
          <div
            className="h-full rounded-full bg-foreground/20 transition-all duration-500"
            style={{ width: `${percent}%` }}
          />
        </div>

        <div className="flex-1 space-y-2">
          {orderedTasks.length > 0 ? (
            orderedTasks.slice(0, 4).map((task) => (
              <div
                key={task.id}
                className={cn(
                  "rounded-xl border bg-background/70 px-3 py-2 backdrop-blur-sm",
                  accentBorderClassName
                )}
              >
                <p className="truncate text-sm font-medium text-foreground">{task.title}</p>
                <p className="text-xs text-muted-foreground">
                  {task.children.length > 0
                    ? `${task.children.length} subtasks`
                    : task.completed
                      ? "Completed"
                      : "Single task"}
                </p>
              </div>
            ))
          ) : (
            <div className="rounded-xl border border-dashed border-border/70 bg-background/60 px-3 py-4 text-sm text-muted-foreground">
              No parent tasks yet
            </div>
          )}

          {orderedTasks.length > 4 ? (
            <p className="text-xs text-muted-foreground">
              +{orderedTasks.length - 4} more parent tasks
            </p>
          ) : null}
        </div>

        <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
          <span>Open category</span>
          <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </div>
      </div>
    </div>
  )
}
