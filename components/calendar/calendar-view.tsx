"use client"

import { useMemo } from "react"
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon,
  Check,
  Circle,
  Minus
} from "lucide-react"
import { useStore, calculateProgress } from "@/lib/store"
import { CalendarView as CalendarViewType } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const VIEW_OPTIONS: { value: CalendarViewType; label: string }[] = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
]

export function CalendarView() {
  const selectedDate = useStore(state => state.selectedDate)
  const calendarView = useStore(state => state.calendarView)
  const dailyRecords = useStore(state => state.dailyRecords)
  const { setSelectedDate, setCalendarView, navigateCalendar, goToToday } = useStore()

  const currentDate = new Date(selectedDate)
  const today = new Date().toISOString().split('T')[0]

  // Get calendar days for month view
  const calendarDays = useMemo(() => {
    const year = currentDate.getFullYear()
    const month = currentDate.getMonth()
    
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    
    const days: { date: string; isCurrentMonth: boolean }[] = []
    
    // Previous month days
    const firstDayOfWeek = firstDay.getDay()
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const date = new Date(year, month, -i)
      days.push({
        date: date.toISOString().split('T')[0],
        isCurrentMonth: false
      })
    }
    
    // Current month days
    for (let i = 1; i <= lastDay.getDate(); i++) {
      const date = new Date(year, month, i)
      days.push({
        date: date.toISOString().split('T')[0],
        isCurrentMonth: true
      })
    }
    
    // Next month days
    const remainingDays = 42 - days.length
    for (let i = 1; i <= remainingDays; i++) {
      const date = new Date(year, month + 1, i)
      days.push({
        date: date.toISOString().split('T')[0],
        isCurrentMonth: false
      })
    }
    
    return days
  }, [currentDate])

  // Get week days
  const weekDays = useMemo(() => {
    const start = new Date(currentDate)
    start.setDate(start.getDate() - start.getDay())
    
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(start)
      date.setDate(date.getDate() + i)
      return date.toISOString().split('T')[0]
    })
  }, [currentDate])

  // Get year months
  const yearMonths = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => ({
      month: i,
      label: MONTHS[i].slice(0, 3)
    }))
  }, [])

  const getDayStatus = (dateStr: string) => {
    const record = dailyRecords[dateStr]
    if (!record || record.tasks.length === 0) {
      return 'empty'
    }
    
    const { total, completed } = calculateProgress(record.tasks)
    if (completed === total) return 'complete'
    if (completed > 0) return 'partial'
    return 'empty'
  }

  const getTitle = () => {
    const year = currentDate.getFullYear()
    const month = MONTHS[currentDate.getMonth()]
    
    switch (calendarView) {
      case 'day':
        return `${month} ${currentDate.getDate()}, ${year}`
      case 'week':
        return `Week of ${month} ${currentDate.getDate()}, ${year}`
      case 'month':
        return `${month} ${year}`
      case 'year':
        return `${year}`
    }
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <CalendarIcon className="h-5 w-5 text-primary" />
          <h3 className="font-semibold text-foreground">{getTitle()}</h3>
        </div>
        
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={goToToday}>
            Today
          </Button>
          <div className="flex items-center border rounded-lg overflow-hidden">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => navigateCalendar('prev')}
              className="rounded-none"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => navigateCalendar('next')}
              className="rounded-none"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* View selector */}
      <div className="flex items-center gap-1 p-1 bg-muted rounded-lg">
        {VIEW_OPTIONS.map((option) => (
          <Button
            key={option.value}
            variant={calendarView === option.value ? "default" : "ghost"}
            size="sm"
            onClick={() => setCalendarView(option.value)}
            className="flex-1"
          >
            {option.label}
          </Button>
        ))}
      </div>

      {/* Calendar grid */}
      {calendarView === 'month' && (
        <div className="space-y-2">
          {/* Day headers */}
          <div className="grid grid-cols-7 gap-1">
            {DAYS.map((day) => (
              <div key={day} className="text-center text-xs font-medium text-muted-foreground py-2">
                {day}
              </div>
            ))}
          </div>
          
          {/* Days grid */}
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map(({ date, isCurrentMonth }) => {
              const status = getDayStatus(date)
              const isSelected = date === selectedDate
              const isToday = date === today
              const dayNum = new Date(date).getDate()
              
              return (
                <button
                  key={date}
                  onClick={() => setSelectedDate(date)}
                  className={cn(
                    "aspect-square p-1 rounded-lg flex flex-col items-center justify-center gap-1 transition-all",
                    "hover:bg-accent",
                    !isCurrentMonth && "opacity-40",
                    isSelected && "bg-primary text-primary-foreground hover:bg-primary",
                    isToday && !isSelected && "ring-2 ring-primary"
                  )}
                >
                  <span className="text-sm">{dayNum}</span>
                  <div className="flex items-center justify-center h-3">
                    {status === 'complete' && (
                      <Check className={cn(
                        "h-3 w-3",
                        isSelected ? "text-primary-foreground" : "text-green-500"
                      )} />
                    )}
                    {status === 'partial' && (
                      <Minus className={cn(
                        "h-3 w-3",
                        isSelected ? "text-primary-foreground" : "text-yellow-500"
                      )} />
                    )}
                    {status === 'empty' && isCurrentMonth && (
                      <Circle className={cn(
                        "h-2 w-2",
                        isSelected ? "text-primary-foreground/50" : "text-muted-foreground/30"
                      )} />
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Week view */}
      {calendarView === 'week' && (
        <div className="space-y-2">
          <div className="grid grid-cols-7 gap-2">
            {weekDays.map((date) => {
              const status = getDayStatus(date)
              const isSelected = date === selectedDate
              const isToday = date === today
              const dayDate = new Date(date)
              
              return (
                <button
                  key={date}
                  onClick={() => setSelectedDate(date)}
                  className={cn(
                    "p-3 rounded-xl flex flex-col items-center gap-2 transition-all",
                    "hover:bg-accent border",
                    isSelected && "bg-primary text-primary-foreground border-primary",
                    isToday && !isSelected && "border-primary",
                    !isSelected && "border-border"
                  )}
                >
                  <span className="text-xs font-medium opacity-70">
                    {DAYS[dayDate.getDay()]}
                  </span>
                  <span className="text-xl font-semibold">
                    {dayDate.getDate()}
                  </span>
                  <div className="flex items-center gap-1">
                    {status === 'complete' && (
                      <div className={cn(
                        "w-2 h-2 rounded-full",
                        isSelected ? "bg-primary-foreground" : "bg-green-500"
                      )} />
                    )}
                    {status === 'partial' && (
                      <div className={cn(
                        "w-2 h-2 rounded-full",
                        isSelected ? "bg-primary-foreground" : "bg-yellow-500"
                      )} />
                    )}
                    {status === 'empty' && (
                      <div className={cn(
                        "w-2 h-2 rounded-full",
                        isSelected ? "bg-primary-foreground/30" : "bg-muted-foreground/20"
                      )} />
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Day view */}
      {calendarView === 'day' && (
        <div className="text-center py-8">
          <div className={cn(
            "inline-flex flex-col items-center p-6 rounded-2xl",
            selectedDate === today ? "bg-primary/10" : "bg-muted"
          )}>
            <span className="text-sm font-medium text-muted-foreground">
              {DAYS[currentDate.getDay()]}
            </span>
            <span className="text-5xl font-bold text-foreground mt-1">
              {currentDate.getDate()}
            </span>
            <span className="text-sm text-muted-foreground mt-1">
              {MONTHS[currentDate.getMonth()]} {currentDate.getFullYear()}
            </span>
            
            <div className="mt-4">
              {(() => {
                const status = getDayStatus(selectedDate)
                if (status === 'complete') {
                  return (
                    <span className="flex items-center gap-1 text-sm text-green-600 dark:text-green-400">
                      <Check className="h-4 w-4" />
                      All tasks complete
                    </span>
                  )
                }
                if (status === 'partial') {
                  return (
                    <span className="flex items-center gap-1 text-sm text-yellow-600 dark:text-yellow-400">
                      <Minus className="h-4 w-4" />
                      In progress
                    </span>
                  )
                }
                return (
                  <span className="text-sm text-muted-foreground">
                    No tasks yet
                  </span>
                )
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Year view */}
      {calendarView === 'year' && (
        <div className="grid grid-cols-4 gap-2">
          {yearMonths.map(({ month, label }) => {
            const monthDate = new Date(currentDate.getFullYear(), month, 1)
            const isCurrentMonth = month === new Date().getMonth() && 
              currentDate.getFullYear() === new Date().getFullYear()
            
            // Get completion stats for this month
            const monthDays = new Date(currentDate.getFullYear(), month + 1, 0).getDate()
            let completeDays = 0
            let partialDays = 0
            
            for (let d = 1; d <= monthDays; d++) {
              const dateStr = new Date(currentDate.getFullYear(), month, d).toISOString().split('T')[0]
              const status = getDayStatus(dateStr)
              if (status === 'complete') completeDays++
              else if (status === 'partial') partialDays++
            }
            
            return (
              <button
                key={month}
                onClick={() => {
                  setSelectedDate(monthDate.toISOString().split('T')[0])
                  setCalendarView('month')
                }}
                className={cn(
                  "p-4 rounded-xl border transition-all hover:bg-accent",
                  isCurrentMonth && "border-primary bg-primary/5"
                )}
              >
                <span className="font-medium">{label}</span>
                <div className="mt-2 flex items-center gap-2 text-xs">
                  {completeDays > 0 && (
                    <span className="flex items-center gap-0.5 text-green-600 dark:text-green-400">
                      <Check className="h-3 w-3" />
                      {completeDays}
                    </span>
                  )}
                  {partialDays > 0 && (
                    <span className="flex items-center gap-0.5 text-yellow-600 dark:text-yellow-400">
                      <Minus className="h-3 w-3" />
                      {partialDays}
                    </span>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground pt-2">
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-full bg-green-500" />
          <span>Complete</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-full bg-yellow-500" />
          <span>Partial</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-full bg-muted-foreground/20" />
          <span>Empty</span>
        </div>
      </div>
    </div>
  )
}
