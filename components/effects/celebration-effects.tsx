"use client"

import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"

interface CelebrationEffectsProps {
  type: 'small' | 'medium' | 'large'
}

interface Particle {
  id: number
  x: number
  delay: number
  color: string
  size: number
  duration: number
}

const COLORS = [
  'bg-green-400',
  'bg-green-500',
  'bg-emerald-400',
  'bg-teal-400',
  'bg-yellow-400',
  'bg-amber-400',
]

export function CelebrationEffects({ type }: CelebrationEffectsProps) {
  const [particles, setParticles] = useState<Particle[]>([])

  useEffect(() => {
    const count = type === 'small' ? 8 : type === 'medium' ? 20 : 40
    
    const newParticles: Particle[] = Array.from({ length: count }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      delay: Math.random() * 0.5,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      size: type === 'small' ? 6 : type === 'medium' ? 8 : 10,
      duration: 2 + Math.random() * 2,
    }))

    setParticles(newParticles)

    // Clear after animation
    const timeout = setTimeout(() => {
      setParticles([])
    }, 4000)

    return () => clearTimeout(timeout)
  }, [type])

  if (particles.length === 0) return null

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {particles.map((particle) => (
        <div
          key={particle.id}
          className={cn(
            "absolute rounded-full animate-confetti",
            particle.color
          )}
          style={{
            left: `${particle.x}%`,
            top: '-20px',
            width: `${particle.size}px`,
            height: `${particle.size}px`,
            animationDelay: `${particle.delay}s`,
            animationDuration: `${particle.duration}s`,
          }}
        />
      ))}

      {/* Success checkmark for medium/large */}
      {(type === 'medium' || type === 'large') && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <div 
            className={cn(
              "rounded-full bg-primary/20 backdrop-blur-sm animate-bounce-in flex items-center justify-center",
              type === 'medium' ? "w-16 h-16" : "w-24 h-24"
            )}
          >
            <svg 
              className={cn(
                "text-primary",
                type === 'medium' ? "w-8 h-8" : "w-12 h-12"
              )}
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="3"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
        </div>
      )}

      {/* Floating emojis for large celebration */}
      {type === 'large' && (
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2 flex gap-4">
          {['🎉', '✨', '🌟'].map((emoji, i) => (
            <span
              key={i}
              className="text-4xl animate-float-up"
              style={{ animationDelay: `${i * 0.2}s` }}
            >
              {emoji}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
