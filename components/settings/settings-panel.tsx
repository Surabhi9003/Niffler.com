"use client"

import { 
  Settings, 
  Moon, 
  Sun, 
  Monitor,
  Sparkles,
  Gamepad2,
  Share2,
  Lock,
  Users,
  Globe
} from "lucide-react"
import { useTheme } from "next-themes"
import { useStore } from "@/lib/store"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

export function SettingsPanel() {
  const { theme, setTheme } = useTheme()
  const settings = useStore(state => state.settings)
  const { updateSettings, toggleCelebrations, toggleGamification } = useStore()

  const themeOptions = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
  ]

  const sharingOptions = [
    { value: 'private', label: 'Private', icon: Lock, description: 'Only you can see' },
    { value: 'specific', label: 'Share with people', icon: Users, description: 'Selected users only' },
    { value: 'public', label: 'Public link', icon: Globe, description: 'Anyone with link' },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Settings className="h-5 w-5 text-primary" />
        <h3 className="font-semibold text-foreground">Settings</h3>
      </div>

      {/* Theme */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">Theme</Label>
        <div className="grid grid-cols-3 gap-2">
          {themeOptions.map((option) => {
            const Icon = option.icon
            return (
              <Button
                key={option.value}
                variant={theme === option.value ? "default" : "outline"}
                onClick={() => setTheme(option.value)}
                className="flex flex-col gap-1 h-auto py-3"
              >
                <Icon className="h-4 w-4" />
                <span className="text-xs">{option.label}</span>
              </Button>
            )
          })}
        </div>
      </div>

      {/* Celebration Effects */}
      <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
        <div className="flex items-center gap-3">
          <Sparkles className="h-5 w-5 text-primary" />
          <div>
            <Label className="text-sm font-medium">Celebration Effects</Label>
            <p className="text-xs text-muted-foreground">
              Show confetti and animations on completion
            </p>
          </div>
        </div>
        <Switch
          checked={settings.celebrationEffects}
          onCheckedChange={toggleCelebrations}
        />
      </div>

      {/* Gamification */}
      <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
        <div className="flex items-center gap-3">
          <Gamepad2 className="h-5 w-5 text-primary" />
          <div>
            <Label className="text-sm font-medium">Gamification</Label>
            <p className="text-xs text-muted-foreground">
              Enable niffler challenges and coin system
            </p>
          </div>
        </div>
        <Switch
          checked={settings.gamificationEnabled}
          onCheckedChange={(checked) => toggleGamification(checked)}
        />
      </div>

      {/* Sharing */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Share2 className="h-4 w-4 text-primary" />
          <Label className="text-sm font-medium">Sharing Mode</Label>
        </div>
        
        <Select
          value={settings.sharingMode}
          onValueChange={(value: 'private' | 'specific' | 'public') => 
            updateSettings({ sharingMode: value })
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {sharingOptions.map((option) => {
              const Icon = option.icon
              return (
                <SelectItem key={option.value} value={option.value}>
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4" />
                    <div>
                      <div className="font-medium">{option.label}</div>
                      <div className="text-xs text-muted-foreground">
                        {option.description}
                      </div>
                    </div>
                  </div>
                </SelectItem>
              )
            })}
          </SelectContent>
        </Select>

        {settings.sharingMode !== 'private' && (
          <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
            <p className="text-xs text-muted-foreground">
              {settings.sharingMode === 'public' 
                ? 'Anyone with your link can view your progress'
                : 'Share your progress with specific people'
              }
            </p>
            <Button variant="outline" size="sm" className="mt-2 w-full">
              {settings.sharingMode === 'public' ? 'Copy Link' : 'Manage Access'}
            </Button>
          </div>
        )}
      </div>

      {/* App info */}
      <div className="pt-4 border-t">
        <div className="text-center text-xs text-muted-foreground">
          <p className="font-medium text-foreground">DeepPath</p>
          <p>Productivity System</p>
          <p className="mt-1">Data stored locally and synced to cloud</p>
        </div>
      </div>
    </div>
  )
}
