"use client"

import { useEffect, useState } from "react"
import { Timer, AlertCircle } from "lucide-react"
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

interface TimerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  taskId: string
  date: string
  taskTitle: string
  initialMinutes?: number
}

const presetTimes = [5, 10, 15, 25, 30, 45, 60]

export function TimerDialog({ 
  open, 
  onOpenChange, 
  taskId, 
  date,
  taskTitle,
  initialMinutes = 25,
}: TimerDialogProps) {
  const [minutes, setMinutes] = useState(initialMinutes)
  const { startTimer } = useStore()
  const gamificationEnabled = useStore(state => state.settings.gamificationEnabled)

  useEffect(() => {
    if (open) {
      setMinutes(initialMinutes)
    }
  }, [initialMinutes, open])

  const handleStart = () => {
    startTimer(taskId, date, minutes)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Timer className="h-5 w-5 text-primary" />
            Set Timer
          </DialogTitle>
          <DialogDescription>
            Set a strict timer for &quot;{taskTitle}&quot;
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Warning */}
          <div className="flex items-start gap-3 p-3 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-400">
            <AlertCircle className="h-5 w-5 mt-0.5 shrink-0" />
            <div className="text-sm">
              <p className="font-medium">Timer cannot be stopped</p>
              <p className="text-xs opacity-80 mt-1">
                Once started, this timer will run until completed or expired. 
                It cannot be paused, stopped, or reset.
              </p>
            </div>
          </div>

          {/* Preset times */}
          <div className="space-y-2">
            <Label>Quick Select</Label>
            <div className="flex flex-wrap gap-2">
              {presetTimes.map((time) => (
                <Button
                  key={time}
                  variant={minutes === time ? "default" : "outline"}
                  size="sm"
                  onClick={() => setMinutes(time)}
                >
                  {time}m
                </Button>
              ))}
            </div>
          </div>

          {/* Custom time */}
          <div className="space-y-2">
            <Label htmlFor="custom-time">Custom Minutes</Label>
            <Input
              id="custom-time"
              type="number"
              min={1}
              max={240}
              value={minutes}
              onChange={(e) => setMinutes(Math.max(1, parseInt(e.target.value) || 1))}
            />
          </div>

          {/* Gamification info */}
          {gamificationEnabled && (
            <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
              <p className="text-sm font-medium text-primary">Niffler Challenge</p>
              <p className="text-xs text-muted-foreground mt-1">
                A niffler will try to burrow in during this timer. 
                Complete the task before time runs out to catch it and earn coins!
              </p>
              <div className="mt-2 text-xs">
                <span className="text-green-600 dark:text-green-400">
                  Early: +1 coin per minute saved
                </span>
                <br />
                <span className="text-destructive">
                  Late: -1 coin per minute exceeded
                </span>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleStart}>
            <Timer className="h-4 w-4 mr-2" />
            Start Timer ({minutes}m)
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
