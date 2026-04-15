"use client"

import { useEffect, useState } from "react"
import { AlertTriangle, Timer } from "lucide-react"
import { NifflerAnimation } from "../gamification/niffler-animation"
import { useStore } from "@/lib/store"
import { TaskTimer as TaskTimerType } from "@/lib/types"
import { cn } from "@/lib/utils"

interface TemplateTaskTimerProps {
  timer: TaskTimerType
  taskId: string
  completed: boolean
}

export function TemplateTaskTimer({ timer, taskId, completed }: TemplateTaskTimerProps) {
  const [timeLeft, setTimeLeft] = useState(0)
  const [isExpired, setIsExpired] = useState(false)
  const [overtimeSeconds, setOvertimeSeconds] = useState(0)

  const { updateTemplateTask, removeCoins, nifflerEnters } = useStore()
  const gamificationEnabled = useStore(state => state.settings.gamificationEnabled)
  const activeNifflers = useStore(state => state.gamification.activeNifflers)

  const niffler = activeNifflers.find(instance => instance.taskId === taskId)

  useEffect(() => {
    if (completed || !timer.isRunning || !timer.startedAt) return

    const calculateTimeLeft = () => {
      const startTime = new Date(timer.startedAt!).getTime()
      const endTime = startTime + timer.duration * 1000
      const now = Date.now()
      return Math.floor((endTime - now) / 1000)
    }

    const interval = window.setInterval(() => {
      const remaining = calculateTimeLeft()

      if (remaining <= 0) {
        setIsExpired(true)
        const overtime = Math.abs(remaining)
        setOvertimeSeconds(overtime)
        setTimeLeft(0)

        if (!timer.isExpired) {
          updateTemplateTask(taskId, {
            timer: {
              ...timer,
              isExpired: true,
            },
          })

          if (gamificationEnabled) {
            nifflerEnters(taskId)
          }
        }

        if (gamificationEnabled && overtime > 0 && overtime % 60 === 0) {
          removeCoins(1)
        }
      } else {
        setTimeLeft(remaining)
        setIsExpired(false)
      }
    }, 1000)

    const initialRemaining = calculateTimeLeft()
    if (initialRemaining <= 0) {
      setIsExpired(true)
      setOvertimeSeconds(Math.abs(initialRemaining))
      setTimeLeft(0)
    } else {
      setTimeLeft(initialRemaining)
    }

    return () => window.clearInterval(interval)
  }, [completed, gamificationEnabled, nifflerEnters, removeCoins, taskId, timer, updateTemplateTask])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  if (completed) return null

  return (
    <div className="flex items-center gap-3">
      <div
        className={cn(
          "flex items-center gap-2 rounded-md px-2 py-1 text-xs font-mono",
          isExpired ? "animate-pulse bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"
        )}
      >
        {isExpired ? <AlertTriangle className="h-3 w-3" /> : <Timer className="h-3 w-3" />}
        <span>{isExpired ? `-${formatTime(overtimeSeconds)}` : formatTime(timeLeft)}</span>
      </div>

      {gamificationEnabled && niffler && (
        <NifflerAnimation
          isActive={true}
          hasEntered={isExpired}
          coinsStolen={Math.floor(overtimeSeconds / 60)}
        />
      )}
    </div>
  )
}
