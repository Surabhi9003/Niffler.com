"use client"

import { useState } from "react"
import { Link2, Target, Unlink } from "lucide-react"
import { useStore } from "@/lib/store"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"

interface LinkOngoingDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  taskId: string
  date: string
  currentLinkId?: string
  currentValue?: number
}

export function LinkOngoingDialog({ 
  open, 
  onOpenChange, 
  taskId, 
  date,
  currentLinkId,
  currentValue
}: LinkOngoingDialogProps) {
  const [selectedGoal, setSelectedGoal] = useState<string | null>(currentLinkId || null)
  const [contributionValue, setContributionValue] = useState(currentValue || 1)
  
  const ongoingTasks = useStore(state => state.ongoingTasks)
  const { linkToOngoingTask, unlinkFromOngoingTask } = useStore()

  const handleLink = () => {
    if (selectedGoal) {
      linkToOngoingTask(taskId, date, selectedGoal, contributionValue)
    }
    onOpenChange(false)
  }

  const handleUnlink = () => {
    unlinkFromOngoingTask(taskId, date)
    setSelectedGoal(null)
    onOpenChange(false)
  }

  const activeGoals = ongoingTasks.filter(t => !t.completed)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link2 className="h-5 w-5 text-primary" />
            Link to Ongoing Goal
          </DialogTitle>
          <DialogDescription>
            Completing this task will contribute to your long-term goal
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {activeGoals.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Target className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p className="text-sm">No active goals</p>
              <p className="text-xs">Create an ongoing task first</p>
            </div>
          ) : (
            <>
              {/* Goal selection */}
              <div className="space-y-2">
                <Label>Select Goal</Label>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {activeGoals.map((goal) => {
                    const progress = (goal.currentValue / goal.targetValue) * 100
                    return (
                      <button
                        key={goal.id}
                        onClick={() => setSelectedGoal(goal.id)}
                        className={cn(
                          "w-full p-3 rounded-lg border text-left transition-colors",
                          selectedGoal === goal.id
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-primary/50"
                        )}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-sm">{goal.title}</span>
                          <span className="text-xs text-muted-foreground">
                            {goal.currentValue}/{goal.targetValue} {goal.unit}
                          </span>
                        </div>
                        <Progress value={progress} className="h-1.5" />
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Contribution value */}
              {selectedGoal && (
                <div className="space-y-2">
                  <Label htmlFor="contribution">
                    Contribution Value ({ongoingTasks.find(t => t.id === selectedGoal)?.unit})
                  </Label>
                  <Input
                    id="contribution"
                    type="number"
                    min={1}
                    value={contributionValue}
                    onChange={(e) => setContributionValue(Math.max(1, parseInt(e.target.value) || 1))}
                  />
                  <p className="text-xs text-muted-foreground">
                    When you complete this task, {contributionValue} {ongoingTasks.find(t => t.id === selectedGoal)?.unit} will be added to your goal
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        <DialogFooter>
          {currentLinkId && (
            <Button variant="outline" onClick={handleUnlink} className="mr-auto">
              <Unlink className="h-4 w-4 mr-2" />
              Unlink
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleLink} disabled={!selectedGoal}>
            <Link2 className="h-4 w-4 mr-2" />
            Link
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
