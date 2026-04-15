"use client"

import { useState, useRef, useEffect } from "react"
import { 
  ArrowDown,
  ArrowUp,
  ChevronRight, 
  ChevronDown, 
  Plus, 
  Trash2, 
  Copy, 
  MoreHorizontal,
  Link2,
  Edit3,
  Check,
  X,
  Clock3,
} from "lucide-react"
import { Task } from "@/lib/types"
import { calculateChildTimerDuration, useStore } from "@/lib/store"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Progress } from "@/components/ui/progress"
import { TaskTimer } from "./task-timer"
import { LinkOngoingDialog } from "./link-ongoing-dialog"

interface TaskItemProps {
  task: Task
  date: string
  depth: number
  canMoveUp?: boolean
  canMoveDown?: boolean
  onMoveUp?: () => void
  onMoveDown?: () => void
  onTriggerCelebration?: (intensity: 'small' | 'medium' | 'large') => void
}

export function TaskItem({
  task,
  date,
  depth,
  canMoveUp = false,
  canMoveDown = false,
  onMoveUp,
  onMoveDown,
  onTriggerCelebration,
}: TaskItemProps) {
  const [isExpanded, setIsExpanded] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(task.title)
  const [timerInput, setTimerInput] = useState("")
  const [showLinkDialog, setShowLinkDialog] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const {
    updateTask,
    deleteTask,
    duplicateTask,
    toggleTaskComplete,
    addTask,
    indentTask,
    outdentTask,
    reorderTasks,
    startTimer,
  } = useStore()

  const ongoingTasks = useStore(state => state.ongoingTasks)
  const linkedOngoing = ongoingTasks.find(t => t.id === task.ongoingTaskId)

  const hasChildren = task.children.length > 0
  const completedChildren = task.children.filter(c => c.completed).length
  const progress = hasChildren ? (completedChildren / task.children.length) * 100 : 0
  const childDurationSeconds = calculateChildTimerDuration(task)
  const hasRunningTimer = Boolean(task.timer?.isRunning && !task.completed)
  const sortedChildren = task.children.slice().sort((a, b) => a.order - b.order)

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [isEditing])

  useEffect(() => {
    const minutes =
      hasChildren
        ? (childDurationSeconds > 0 ? Math.max(1, Math.round(childDurationSeconds / 60)) : "")
        : (task.timer ? Math.max(1, Math.round(task.timer.duration / 60)) : "")
    setTimerInput(minutes === "" ? "" : String(minutes))
  }, [childDurationSeconds, hasChildren, task.timer])

  const handleToggleComplete = () => {
    const wasCompleted = task.completed
    toggleTaskComplete(task.id, date)
    
    if (!wasCompleted && onTriggerCelebration) {
      // Determine celebration intensity based on task complexity
      const childCount = countAllChildren(task)
      if (childCount > 10) {
        onTriggerCelebration('large')
      } else if (childCount > 3) {
        onTriggerCelebration('medium')
      } else {
        onTriggerCelebration('small')
      }
    }
  }

  const countAllChildren = (t: Task): number => {
    return t.children.reduce((acc, child) => acc + 1 + countAllChildren(child), 0)
  }

  const handleSaveEdit = () => {
    if (editTitle.trim()) {
      updateTask(task.id, date, { title: editTitle.trim() })
    }
    setIsEditing(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSaveEdit()
    } else if (e.key === 'Escape') {
      setEditTitle(task.title)
      setIsEditing(false)
    } else if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault()
      indentTask(task.id, date)
    } else if (e.key === 'Tab' && e.shiftKey) {
      e.preventDefault()
      outdentTask(task.id, date)
    }
  }

  const handleAddChild = () => {
    addTask(task.id, date, { title: 'New subtask' })
    setIsExpanded(true)
  }

  const formatMinutes = (totalSeconds: number) => {
    const totalMinutes = Math.max(1, Math.round(totalSeconds / 60))
    return `${totalMinutes} min`
  }

  const handleSaveTimer = () => {
    if (hasChildren) return
    const parsedMinutes = Number(timerInput)
    if (!Number.isFinite(parsedMinutes) || parsedMinutes <= 0) return

    updateTask(task.id, date, {
      timer: {
        duration: Math.round(parsedMinutes * 60),
        isRunning: false,
        isExpired: false,
      }
    })
  }

  const handleTimerInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSaveTimer()
    }
  }

  const handleStartTimer = () => {
    const parsedMinutes = hasChildren
      ? Math.max(1, Math.round(childDurationSeconds / 60))
      : Number(timerInput)
    if (!Number.isFinite(parsedMinutes) || parsedMinutes <= 0) return
    if (task.timer?.isRunning) return

    if (!hasChildren && (!task.timer || Math.max(1, Math.round(task.timer.duration / 60)) !== Math.round(parsedMinutes))) {
      updateTask(task.id, date, {
        timer: {
          duration: Math.round(parsedMinutes * 60),
          isRunning: false,
          isExpired: false,
        }
      })
    }

    startTimer(task.id, date, Math.round(parsedMinutes))
  }

  return (
    <div className="group relative">
      <div
        className={cn(
          "flex items-start gap-2 p-2 rounded-lg transition-all duration-200",
          "hover:bg-accent/50",
          task.completed && "opacity-60",
          depth > 0 && "ml-6 border-l-2 border-border pl-4"
        )}
      >
        {/* Expand/Collapse */}
        {hasChildren ? (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="mt-1 text-muted-foreground hover:text-foreground transition-colors"
          >
            {isExpanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>
        ) : (
          <div className="w-4" />
        )}

        {/* Checkbox */}
        <Checkbox
          checked={task.completed}
          onCheckedChange={handleToggleComplete}
          className={cn(
            "mt-0.5 size-6 rounded-full border-2 border-primary/60 bg-background shadow-sm transition-all data-[state=checked]:border-primary data-[state=checked]:bg-primary",
            "data-[state=checked]:animate-[bounce-in_0.25s_ease-out]",
            !task.completed && "hover:border-primary"
          )}
        />

        {/* Content */}
        <div className="flex-1 min-w-0">
          {isEditing ? (
            <div className="flex items-center gap-2">
              <Input
                ref={inputRef}
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                onKeyDown={handleKeyDown}
                onBlur={handleSaveEdit}
                className="h-7 text-sm"
              />
              <Button size="sm" variant="ghost" onClick={handleSaveEdit}>
                <Check className="h-3 w-3" />
              </Button>
              <Button size="sm" variant="ghost" onClick={() => {
                setEditTitle(task.title)
                setIsEditing(false)
              }}>
                <X className="h-3 w-3" />
              </Button>
            </div>
          ) : (
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  onClick={() => setIsEditing(true)}
                  className={cn(
                    "text-sm cursor-text hover:underline",
                    task.completed && "line-through text-muted-foreground"
                  )}
                >
                  {task.title}
                </span>

                {linkedOngoing && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                    +{task.contributionValue} {linkedOngoing.unit}
                  </span>
                )}

                {childDurationSeconds > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                    <Clock3 className="h-3 w-3" />
                    {formatMinutes(childDurationSeconds)}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
              <Input
                type="number"
                className="h-8 w-20 text-sm"
                value={timerInput}
                onChange={(e) => setTimerInput(e.target.value)}
                onKeyDown={handleTimerInputKeyDown}
                onBlur={handleSaveTimer}
                disabled={hasChildren}
                placeholder="Min"
              />

                <button
                  type="button"
                  onClick={handleStartTimer}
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
              </div>

              {/* Timer display */}
              {task.timer?.isRunning && (
                <TaskTimer 
                  timer={task.timer} 
                  taskId={task.id}
                  date={date}
                  completed={task.completed}
                />
              )}

              {/* Child progress */}
              {hasChildren && (
                <div className="flex items-center gap-2 mt-1">
                  <Progress value={progress} className="h-1.5 w-24" />
                  <span className="text-xs text-muted-foreground">
                    {completedChildren}/{task.children.length}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 opacity-70 transition-opacity group-hover:opacity-100">
          <Button
            size="sm"
            variant="ghost"
            onClick={onMoveUp}
            disabled={!canMoveUp}
            className="h-7 w-7 p-0"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </Button>

          <Button
            size="sm"
            variant="ghost"
            onClick={onMoveDown}
            disabled={!canMoveDown}
            className="h-7 w-7 p-0"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </Button>

          <Button
            size="sm"
            variant="ghost"
            onClick={handleAddChild}
            className="h-7 w-7 p-0"
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="ghost" className="h-7 w-7 p-0">
                <MoreHorizontal className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setIsEditing(true)}>
                <Edit3 className="h-4 w-4 mr-2" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => duplicateTask(task.id, date)}>
                <Copy className="h-4 w-4 mr-2" />
                Duplicate
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setShowLinkDialog(true)}>
                <Link2 className="h-4 w-4 mr-2" />
                Link to Goal
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={() => deleteTask(task.id, date)}
                className="text-destructive"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Children */}
      {hasChildren && isExpanded && (
        <div className="mt-1">
          {sortedChildren.map((child, index) => (
            <TaskItem
              key={child.id}
              task={child}
              date={date}
              depth={depth + 1}
              canMoveUp={index > 0}
              canMoveDown={index < sortedChildren.length - 1}
              onMoveUp={() => {
                const reorderedIds = sortedChildren.map(item => item.id)
                const childIndex = reorderedIds.indexOf(child.id)
                if (childIndex <= 0) return
                ;[reorderedIds[childIndex - 1], reorderedIds[childIndex]] = [
                  reorderedIds[childIndex],
                  reorderedIds[childIndex - 1],
                ]
                reorderTasks(task.id, date, reorderedIds)
              }}
              onMoveDown={() => {
                const reorderedIds = sortedChildren.map(item => item.id)
                const childIndex = reorderedIds.indexOf(child.id)
                if (childIndex === -1 || childIndex >= reorderedIds.length - 1) return
                ;[reorderedIds[childIndex], reorderedIds[childIndex + 1]] = [
                  reorderedIds[childIndex + 1],
                  reorderedIds[childIndex],
                ]
                reorderTasks(task.id, date, reorderedIds)
              }}
              onTriggerCelebration={onTriggerCelebration}
            />
          ))}
        </div>
      )}
      {/* Link to Ongoing Dialog */}
      <LinkOngoingDialog
        open={showLinkDialog}
        onOpenChange={setShowLinkDialog}
        taskId={task.id}
        date={date}
        currentLinkId={task.ongoingTaskId}
        currentValue={task.contributionValue}
      />
    </div>
  )
}
