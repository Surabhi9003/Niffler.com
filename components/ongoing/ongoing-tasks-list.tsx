"use client"

import { useState } from "react"
import { 
  Target, 
  Plus, 
  MoreHorizontal, 
  Edit3, 
  Trash2, 
  Check,
  Calendar,
  Eye,
  EyeOff
} from "lucide-react"
import { useStore } from "@/lib/store"
import { OngoingTask } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { OngoingTaskDialog } from "./ongoing-task-dialog"
import { cn } from "@/lib/utils"

export function OngoingTasksList() {
  const [showCompleted, setShowCompleted] = useState(false)
  const [editingTask, setEditingTask] = useState<OngoingTask | null>(null)
  const [showNewDialog, setShowNewDialog] = useState(false)

  const ongoingTasks = useStore(state => state.ongoingTasks)
  const { deleteOngoingTask, toggleOngoingTaskComplete } = useStore()

  const activeTasks = ongoingTasks.filter(t => !t.completed)
  const completedTasks = ongoingTasks.filter(t => t.completed)
  const visibleTasks = showCompleted ? ongoingTasks : activeTasks

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Target className="h-5 w-5 text-primary" />
          <div>
            <h3 className="font-semibold text-foreground">Ongoing Goals</h3>
            <p className="text-xs text-muted-foreground">
              {activeTasks.length} active, {completedTasks.length} completed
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

      {/* Task list */}
      <div className="space-y-3">
        {visibleTasks.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Target className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm">No ongoing goals</p>
            <p className="text-xs">Create your first long-term goal</p>
          </div>
        ) : (
          visibleTasks.map((task) => {
            const progress = Math.min(100, (task.currentValue / task.targetValue) * 100)
            const isOverTarget = task.currentValue >= task.targetValue
            
            return (
              <div
                key={task.id}
                className={cn(
                  "p-4 rounded-xl border bg-card transition-all",
                  task.completed && "opacity-60",
                  isOverTarget && !task.completed && "border-primary/50 bg-primary/5"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleOngoingTaskComplete(task.id)}
                        className={cn(
                          "h-6 w-6 p-0 rounded-full",
                          task.completed && "bg-primary text-primary-foreground"
                        )}
                      >
                        {task.completed && <Check className="h-3 w-3" />}
                      </Button>
                      <h4 className={cn(
                        "font-medium text-sm",
                        task.completed && "line-through text-muted-foreground"
                      )}>
                        {task.title}
                      </h4>
                    </div>
                    
                    {task.description && (
                      <p className="text-xs text-muted-foreground mt-1 ml-8">
                        {task.description}
                      </p>
                    )}

                    {/* Progress bar */}
                    <div className="mt-3 ml-8 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">
                          {task.currentValue} / {task.targetValue} {task.unit}
                        </span>
                        <span className={cn(
                          "font-medium",
                          progress >= 100 ? "text-green-600 dark:text-green-400" : "text-foreground"
                        )}>
                          {Math.round(progress)}%
                        </span>
                      </div>
                      <Progress 
                        value={progress} 
                        className={cn(
                          "h-2",
                          progress >= 100 && "[&>div]:bg-green-500"
                        )}
                      />
                    </div>

                    {/* Dates */}
                    <div className="flex items-center gap-3 mt-2 ml-8 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        Started {formatDate(task.startDate)}
                      </span>
                      {task.endDate && (
                        <span>
                          Due {formatDate(task.endDate)}
                        </span>
                      )}
                    </div>
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setEditingTask(task)}>
                        <Edit3 className="h-4 w-4 mr-2" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => deleteOngoingTask(task.id)}
                        className="text-destructive"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Add button */}
      <Button
        variant="outline"
        onClick={() => setShowNewDialog(true)}
        className="w-full border-dashed hover:border-primary hover:bg-primary/5"
      >
        <Plus className="h-4 w-4 mr-2" />
        Add Goal
      </Button>

      {/* New task dialog */}
      <OngoingTaskDialog
        open={showNewDialog}
        onOpenChange={setShowNewDialog}
      />

      {/* Edit task dialog */}
      {editingTask && (
        <OngoingTaskDialog
          open={true}
          onOpenChange={() => setEditingTask(null)}
          task={editingTask}
        />
      )}
    </div>
  )
}
