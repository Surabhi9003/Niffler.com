"use client"

import { useMemo, useState } from "react"
import { Plus } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { TemplateTask } from "@/lib/types"

interface TaskCategoryAddMenuProps {
  templates: TemplateTask[]
  onAddManual: () => void
  onAddFromTemplate: (templateTaskId: string, quantity: number) => void
}

export function TaskCategoryAddMenu({
  templates,
  onAddManual,
  onAddFromTemplate,
}: TaskCategoryAddMenuProps) {
  const [open, setOpen] = useState(false)
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(templates[0]?.id ?? null)
  const [quantityInput, setQuantityInput] = useState("1")

  const safeQuantity = useMemo(() => {
    const parsed = Number(quantityInput)
    if (!Number.isFinite(parsed) || parsed <= 0) return 1
    return Math.max(1, Math.floor(parsed))
  }, [quantityInput])

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
        <Button
          size="sm"
          variant="outline"
          className="bg-background/80 backdrop-blur-sm"
        >
          <Plus className="mr-1 h-4 w-4" />
          Add Task
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem
          onSelect={() => {
            onAddManual()
            setOpen(false)
          }}
        >
          Add manually
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>Add from template</DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-72 space-y-3 p-3">
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">Template</p>
              <div className="space-y-1">
                {templates.length > 0 ? (
                  templates.map((template) => (
                    <button
                      key={template.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedTemplateId(template.id)
                      }}
                      className={`flex w-full items-center rounded-md border px-2 py-1.5 text-left text-sm transition-colors ${
                        selectedTemplateId === template.id
                          ? "border-primary bg-primary/10 text-foreground"
                          : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                      }`}
                    >
                      <span className="truncate">{template.title}</span>
                    </button>
                  ))
                ) : (
                  <div className="rounded-md border border-dashed px-2 py-2 text-sm text-muted-foreground">
                    No templates available
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">Qty</span>
              <Input
                type="number"
                min={1}
                className="h-8 w-20 text-sm"
                value={quantityInput}
                onChange={(e) => setQuantityInput(e.target.value)}
                onClick={(e) => e.stopPropagation()}
              />
              <Button
                size="sm"
                disabled={!selectedTemplateId || templates.length === 0}
                onClick={(e) => {
                  e.stopPropagation()
                  if (!selectedTemplateId) return
                  onAddFromTemplate(selectedTemplateId, safeQuantity)
                  setOpen(false)
                }}
              >
                Create
              </Button>
            </div>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
