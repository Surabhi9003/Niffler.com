"use client"

import { cn } from "@/lib/utils"

interface NifflerAnimationProps {
  isActive: boolean
  hasEntered: boolean
  coinsStolen: number
}

export function NifflerAnimation({ isActive, hasEntered, coinsStolen }: NifflerAnimationProps) {
  if (!isActive) return null

  return (
    <div className="relative inline-flex items-center">
      {/* Niffler character */}
      <div 
        className={cn(
          "relative transition-all duration-500",
          hasEntered ? "animate-niffler-dig" : "animate-bounce"
        )}
      >
        <svg 
          width="28" 
          height="24" 
          viewBox="0 0 28 24" 
          fill="none"
          className={cn(
            "transition-transform duration-300",
            hasEntered && "scale-110"
          )}
        >
          {/* Niffler body */}
          <ellipse cx="14" cy="14" rx="10" ry="8" className="fill-amber-800 dark:fill-amber-700" />
          
          {/* Belly */}
          <ellipse cx="14" cy="16" rx="6" ry="5" className="fill-amber-600 dark:fill-amber-500" />
          
          {/* Snout */}
          <ellipse cx="22" cy="12" rx="5" ry="3" className="fill-amber-900 dark:fill-amber-800" />
          <ellipse cx="25" cy="12" rx="2" ry="1.5" className="fill-pink-400" />
          
          {/* Eye */}
          <circle cx="18" cy="10" r="2" className="fill-black" />
          <circle cx="18.5" cy="9.5" r="0.8" className="fill-white" />
          
          {/* Ears */}
          <ellipse cx="8" cy="8" rx="3" ry="4" className="fill-amber-900 dark:fill-amber-800" />
          <ellipse cx="8" cy="8" rx="1.5" ry="2.5" className="fill-pink-300" />
          
          {/* Pouch */}
          {hasEntered && (
            <ellipse 
              cx="14" 
              cy="18" 
              rx={4 + Math.min(coinsStolen, 5)} 
              ry={3 + Math.min(coinsStolen, 3)} 
              className="fill-amber-700 dark:fill-amber-600 transition-all duration-300"
            />
          )}
          
          {/* Feet */}
          <ellipse cx="9" cy="21" rx="2.5" ry="1.5" className="fill-amber-900 dark:fill-amber-800" />
          <ellipse cx="19" cy="21" rx="2.5" ry="1.5" className="fill-amber-900 dark:fill-amber-800" />
        </svg>

        {/* Sparkles when not entered */}
        {!hasEntered && (
          <div className="absolute -top-1 -right-1">
            <svg width="12" height="12" viewBox="0 0 12 12" className="animate-pulse">
              <path d="M6 0L7 4L12 6L7 8L6 12L5 8L0 6L5 4Z" className="fill-yellow-400" />
            </svg>
          </div>
        )}
      </div>

      {/* Coins being stolen */}
      {hasEntered && coinsStolen > 0 && (
        <div className="ml-1 flex items-center gap-0.5 text-xs font-medium text-destructive">
          <span className="animate-coin-steal">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="12" cy="12" r="10" className="fill-yellow-500" />
              <text x="12" y="16" textAnchor="middle" className="fill-yellow-800 text-[10px] font-bold">$</text>
            </svg>
          </span>
          <span>-{coinsStolen}</span>
        </div>
      )}
    </div>
  )
}
