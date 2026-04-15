"use client"

import { ListTodo } from "lucide-react"
import { Progress } from "@/components/ui/progress"

interface DailyTaskProgressSummaryProps {
  completed: number
  total: number
}

export function DailyTaskProgressSummary({
  completed,
  total,
}: DailyTaskProgressSummaryProps) {
  const percent = total > 0 ? (completed / total) * 100 : 0

  return (
    <div className="rounded-2xl border bg-card p-4 shadow-sm">
      <div className="mb-3 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <ListTodo className="h-5 w-5" />
        </div>
        <div>
          <h3 className="font-semibold text-foreground">Overall Progress</h3>
          <p className="text-sm text-muted-foreground">
            {completed}/{total} progress items complete
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <Progress value={percent} className="h-2.5" />
        <p className="text-right text-xs text-muted-foreground">
          {total > 0 ? `${Math.round(percent)}% complete` : "No progress items yet"}
        </p>
      </div>
    </div>
  )
}
