"use client"

import { useStore } from "@/lib/store"
import { cn } from "@/lib/utils"

export function CoinDisplay() {
  const coins = useStore(state => state.gamification.coins)
  const enabled = useStore(state => state.settings.gamificationEnabled)

  if (!enabled) return null

  const isNegative = coins < 0

  return (
    <div 
      className={cn(
        "flex items-center gap-2 px-3 py-1.5 rounded-full transition-all duration-300",
        isNegative 
          ? "bg-destructive/10 text-destructive" 
          : "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400"
      )}
    >
      {/* Coin icon */}
      <svg 
        width="20" 
        height="20" 
        viewBox="0 0 24 24" 
        className={cn(
          "transition-transform",
          isNegative && "animate-shake"
        )}
      >
        <circle 
          cx="12" 
          cy="12" 
          r="10" 
          className={cn(
            isNegative ? "fill-destructive/30" : "fill-yellow-400"
          )} 
        />
        <circle 
          cx="12" 
          cy="12" 
          r="8" 
          className={cn(
            isNegative ? "fill-destructive/50" : "fill-yellow-500"
          )} 
        />
        <text 
          x="12" 
          y="16" 
          textAnchor="middle" 
          className={cn(
            "text-[10px] font-bold",
            isNegative ? "fill-destructive" : "fill-yellow-800"
          )}
        >
          $
        </text>
      </svg>

      {/* Coin count */}
      <span className={cn(
        "font-semibold tabular-nums",
        isNegative && "animate-pulse"
      )}>
        {coins}
      </span>

      {/* Trend indicator */}
      {coins !== 0 && (
        <span className="text-xs opacity-60">
          {isNegative ? "debt" : "coins"}
        </span>
      )}
    </div>
  )
}
