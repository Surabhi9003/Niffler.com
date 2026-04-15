"use client"

import { useState, useEffect } from "react"
import { Timer, AlertTriangle } from "lucide-react"
import { TaskTimer as TaskTimerType } from "@/lib/types"
import { useStore } from "@/lib/store"
import { cn } from "@/lib/utils"
import { NifflerAnimation } from "../gamification/niffler-animation"

interface TaskTimerProps {
  timer: TaskTimerType
  taskId: string
  date: string
  completed: boolean
}

export function TaskTimer({ timer, taskId, date, completed }: TaskTimerProps) {
  const [timeLeft, setTimeLeft] = useState(0)
  const [isExpired, setIsExpired] = useState(false)
  const [overtimeSeconds, setOvertimeSeconds] = useState(0)
  
  const { updateTask, removeCoins, nifflerEnters } = useStore()
  const gamificationEnabled = useStore(state => state.settings.gamificationEnabled)
  const activeNifflers = useStore(state => state.gamification.activeNifflers)
  
  const niffler = activeNifflers.find(n => n.taskId === taskId)

  useEffect(() => {
    if (completed || !timer.isRunning || !timer.startedAt) return

    const calculateTimeLeft = () => {
      const startTime = new Date(timer.startedAt).getTime()
      const endTime = startTime + (timer.duration * 1000)
      const now = Date.now()
      const remaining = Math.floor((endTime - now) / 1000)
      return remaining
    }

    const interval = setInterval(() => {
      const remaining = calculateTimeLeft()
      
      if (remaining <= 0) {
        setIsExpired(true)
        const overtime = Math.abs(remaining)
        setOvertimeSeconds(overtime)
        setTimeLeft(0)
        
        // Mark timer as expired if not already
        if (!timer.isExpired) {
          updateTask(taskId, date, {
            timer: { ...timer, isExpired: true }
          })
          
          // Niffler enters when timer expires
          if (gamificationEnabled) {
            nifflerEnters(taskId)
          }
        }
        
        // Remove coins every minute after expiration (1 coin per minute)
        if (gamificationEnabled && overtime > 0 && overtime % 60 === 0) {
          removeCoins(1)
        }
      } else {
        setTimeLeft(remaining)
        setIsExpired(false)
      }
    }, 1000)

    // Initial calculation
    const initialRemaining = calculateTimeLeft()
    if (initialRemaining <= 0) {
      setIsExpired(true)
      setOvertimeSeconds(Math.abs(initialRemaining))
      setTimeLeft(0)
    } else {
      setTimeLeft(initialRemaining)
    }

    return () => clearInterval(interval)
  }, [timer, taskId, date, completed, updateTask, removeCoins, nifflerEnters, gamificationEnabled])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  if (completed) {
    return (
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Timer className="h-3 w-3" />
        <span>Timer completed</span>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3">
      <div
        className={cn(
          "flex items-center gap-2 px-2 py-1 rounded-md text-xs font-mono",
          isExpired 
            ? "bg-destructive/10 text-destructive animate-pulse" 
            : "bg-primary/10 text-primary"
        )}
      >
        {isExpired ? (
          <AlertTriangle className="h-3 w-3" />
        ) : (
          <Timer className="h-3 w-3" />
        )}
        <span>
          {isExpired 
            ? `-${formatTime(overtimeSeconds)}` 
            : formatTime(timeLeft)
          }
        </span>
      </div>

      {/* Niffler animation */}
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
