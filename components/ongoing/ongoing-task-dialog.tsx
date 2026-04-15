"use client"

import { useState, useEffect } from "react"
import { Target } from "lucide-react"
import { useStore } from "@/lib/store"
import { OngoingTask } from "@/lib/types"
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
import { Textarea } from "@/components/ui/textarea"

interface OngoingTaskDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  task?: OngoingTask
}

const UNIT_SUGGESTIONS = [
  'tasks',
  'applications',
  'hours',
  'pages',
  'items',
  'sessions',
  'chapters',
  'exercises',
  'calls',
  'emails'
]

export function OngoingTaskDialog({ 
  open, 
  onOpenChange, 
  task 
}: OngoingTaskDialogProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [targetValue, setTargetValue] = useState(100)
  const [currentValue, setCurrentValue] = useState(0)
  const [unit, setUnit] = useState('tasks')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  const { addOngoingTask, updateOngoingTask } = useStore()

  useEffect(() => {
    if (task) {
      setTitle(task.title)
      setDescription(task.description || '')
      setTargetValue(task.targetValue)
      setCurrentValue(task.currentValue)
      setUnit(task.unit)
      setStartDate(task.startDate)
      setEndDate(task.endDate || '')
    } else {
      setTitle('')
      setDescription('')
      setTargetValue(100)
      setCurrentValue(0)
      setUnit('tasks')
      setStartDate(new Date().toISOString().split('T')[0])
      setEndDate('')
    }
  }, [task, open])

  const handleSubmit = () => {
    if (!title.trim()) return

    const data = {
      title: title.trim(),
      description: description.trim() || undefined,
      targetValue,
      currentValue,
      unit,
      startDate,
      endDate: endDate || undefined
    }

    if (task) {
      updateOngoingTask(task.id, data)
    } else {
      addOngoingTask(data)
    }

    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-primary" />
            {task ? 'Edit Goal' : 'New Ongoing Goal'}
          </DialogTitle>
          <DialogDescription>
            {task 
              ? 'Update your long-term goal'
              : 'Create a goal to track progress over time'
            }
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Monthly Job Applications"
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description (optional)</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your goal..."
              rows={2}
            />
          </div>

          {/* Target and current value */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="target">Target Value</Label>
              <Input
                id="target"
                type="number"
                min={1}
                value={targetValue}
                onChange={(e) => setTargetValue(Math.max(1, parseInt(e.target.value) || 1))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="current">Current Value</Label>
              <Input
                id="current"
                type="number"
                min={0}
                value={currentValue}
                onChange={(e) => setCurrentValue(Math.max(0, parseInt(e.target.value) || 0))}
              />
            </div>
          </div>

          {/* Unit */}
          <div className="space-y-2">
            <Label htmlFor="unit">Unit (what are you measuring?)</Label>
            <Input
              id="unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="e.g., applications, hours, pages"
            />
            <div className="flex flex-wrap gap-1 mt-1">
              {UNIT_SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setUnit(suggestion)}
                  className={`px-2 py-0.5 text-xs rounded-full transition-colors ${
                    unit === suggestion 
                      ? 'bg-primary text-primary-foreground' 
                      : 'bg-muted hover:bg-accent'
                  }`}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start-date">Start Date</Label>
              <Input
                id="start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end-date">End Date (optional)</Label>
              <Input
                id="end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!title.trim()}>
            {task ? 'Update' : 'Create'} Goal
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
