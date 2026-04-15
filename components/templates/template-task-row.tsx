"use client"

import { useEffect, useState } from "react"
import {
  ChevronDown,
  ChevronRight,
  Clock3,
  Copy,
  MoreHorizontal,
  Plus,
  Trash2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { TemplateTask } from "@/lib/types"
import { TemplateTaskTimer } from "./template-task-timer"

type TemplateTaskRowProps = {
  task: TemplateTask
  depth: number
  hasChildren: boolean
  isExpanded: boolean
  onToggleExpanded: () => void
  onTitleChange?: (value: string) => void
  onDurationChange?: (value: number) => void
  onToggleComplete?: () => void
  onAddSubtask?: () => void
  onDuplicate?: () => void
  onDelete?: () => void
  onStart?: (minutes?: number) => void
}

export function TemplateTaskRow({
  task,
  depth,
  hasChildren,
  isExpanded,
  onToggleExpanded,
  onTitleChange,
  onDurationChange,
  onToggleComplete,
  onAddSubtask,
  onDuplicate,
  onDelete,
  onStart,
}: TemplateTaskRowProps) {
  const [durationInput, setDurationInput] = useState(task.duration ? String(task.duration) : "")
  const hasRunningTimer = Boolean(task.timer?.isRunning && !task.completed)

  useEffect(() => {
    setDurationInput(task.duration ? String(task.duration) : "")
  }, [task.duration])

  const formatCompletedTime = (value?: string) => {
    if (!value) return null

    return new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(value))
  }

  const completedTime = formatCompletedTime(task.completedAt)

  const handleSaveDuration = () => {
    const trimmed = durationInput.trim()
    if (!trimmed) return

    const parsed = Number(trimmed)
    if (!Number.isFinite(parsed) || parsed <= 0) return

    onDurationChange?.(parsed)
  }

  return (
    <div
      className={cn(
        "group relative",
        depth > 0 && "ml-6"
      )}
    >
      <div
        className={cn(
          "flex items-start gap-2 rounded-lg p-2 transition-all duration-200",
          "hover:bg-accent/50",
          task.completed && "opacity-60",
          depth > 0 && "border-l-2 border-border pl-4"
        )}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={onToggleExpanded}
            className="mt-1 text-muted-foreground transition-colors hover:text-foreground"
          >
            {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </button>
        ) : (
          <div className="w-4" />
        )}

        <Checkbox
          checked={task.completed}
          onCheckedChange={onToggleComplete}
          className={cn(
            "mt-0.5 size-6 rounded-full border-2 border-primary/60 bg-background shadow-sm transition-all data-[state=checked]:border-primary data-[state=checked]:bg-primary",
            "data-[state=checked]:animate-[bounce-in_0.25s_ease-out]",
            !task.completed && "hover:border-primary"
          )}
        />

        <div className="min-w-0 flex-1">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Input
                value={task.title}
                onChange={(e) => onTitleChange?.(e.target.value)}
                className={cn(
                  "h-8 flex-1 text-sm",
                  task.completed && "text-muted-foreground line-through"
                )}
                placeholder="Task name"
              />

              <button
                type="button"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-border bg-background text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
                onClick={onAddSubtask}
                aria-label="Add subtask"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Input
                type="number"
                className="h-8 w-20 text-sm"
                value={durationInput}
                onChange={(e) => setDurationInput(e.target.value)}
                onBlur={handleSaveDuration}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleSaveDuration()
                  }
                }}
                placeholder="Min"
              />

              <button
                type="button"
                onClick={() => {
                  const parsed = Number(durationInput)
                  onStart?.(Number.isFinite(parsed) && parsed > 0 ? parsed : undefined)
                }}
                aria-label="Start timer"
                className={cn(
                  "inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors",
                  hasRunningTimer
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-background text-muted-foreground hover:border-primary/50 hover:text-foreground"
                )}
              >
                <Clock3 className="h-5 w-5" />
              </button>

              {task.completed && completedTime ? (
                <span className="ml-auto text-xs text-muted-foreground">
                  {completedTime}
                </span>
              ) : null}
            </div>

            {hasRunningTimer && (
              <TemplateTaskTimer
                timer={task.timer!}
                taskId={task.id}
                completed={task.completed}
              />
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 opacity-70 transition-opacity group-hover:opacity-100">
          <Button
            size="sm"
            variant="ghost"
            onClick={onDuplicate}
            className="h-7 w-7 p-0"
          >
            <Copy className="h-3.5 w-3.5" />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="ghost" className="h-7 w-7 p-0">
                <MoreHorizontal className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onDuplicate}>
                <Copy className="mr-2 h-4 w-4" />
                Duplicate
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onDelete} className="text-destructive">
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  )
}
