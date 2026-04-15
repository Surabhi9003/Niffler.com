"use client"

import { useMemo, useState } from "react"
import {
  ArrowLeft,
  Folder,
  FolderOpen,
  MoreHorizontal,
  Plus,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useStore, useTemplateTasks } from "@/lib/store"
import { TemplateTask } from "@/lib/types"
import { cn } from "@/lib/utils"
import { TemplateTaskRow } from "./template-task-row"

const TEMPLATE_CARD_CLASSES = [
  "border-rose-200/80 bg-rose-50/80 dark:border-rose-900/40 dark:bg-rose-950/20",
  "border-violet-200/80 bg-violet-50/80 dark:border-violet-900/40 dark:bg-violet-950/20",
  "border-emerald-200/80 bg-emerald-50/80 dark:border-emerald-900/40 dark:bg-emerald-950/20",
  "border-amber-200/80 bg-amber-50/80 dark:border-amber-900/40 dark:bg-amber-950/20",
  "border-sky-200/80 bg-sky-50/80 dark:border-sky-900/40 dark:bg-sky-950/20",
  "border-fuchsia-200/80 bg-fuchsia-50/80 dark:border-fuchsia-900/40 dark:bg-fuchsia-950/20",
]

const TEMPLATE_FOLDER_COLORS = [
  { name: "Rose", value: "bg-rose-500" },
  { name: "Violet", value: "bg-violet-500" },
  { name: "Emerald", value: "bg-emerald-500" },
  { name: "Amber", value: "bg-amber-500" },
  { name: "Sky", value: "bg-sky-500" },
]

export function TemplatesPanel() {
  const tasks = useTemplateTasks()
  const allFolders = useStore(state => state.folders)
  const addFolder = useStore(state => state.addFolder)
  const addTemplateTask = useStore(state => state.addTemplateTask)
  const updateTemplateTask = useStore(state => state.updateTemplateTask)
  const deleteTemplateTask = useStore(state => state.deleteTemplateTask)
  const duplicateTemplateTask = useStore(state => state.duplicateTemplateTask)
  const toggleTemplateTaskComplete = useStore(state => state.toggleTemplateTaskComplete)
  const startTemplateTimer = useStore(state => state.startTemplateTimer)
  const deleteFolder = useStore(state => state.deleteFolder)

  const [expandedTaskIds, setExpandedTaskIds] = useState<Record<string, boolean>>({})
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null)
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null)
  const [showFolderDialog, setShowFolderDialog] = useState(false)
  const [newFolderName, setNewFolderName] = useState("")
  const [newFolderColor, setNewFolderColor] = useState(TEMPLATE_FOLDER_COLORS[0].value)

  const rootTemplates = useMemo(
    () => tasks.slice().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [tasks]
  )

  const folders = useMemo(
    () => allFolders.filter(folder => folder.type === "templates" || folder.type === "mixed"),
    [allFolders]
  )

  const standaloneTemplates = useMemo(
    () => rootTemplates.filter(task => !task.folderId),
    [rootTemplates]
  )

  const folderTemplates = useMemo(
    () => rootTemplates.filter(task => task.folderId === selectedFolderId),
    [rootTemplates, selectedFolderId]
  )

  const selectedFolder = folders.find(folder => folder.id === selectedFolderId) ?? null
  const selectedTemplate = rootTemplates.find(task => task.id === selectedTemplateId) ?? null

  const toggleExpanded = (taskId: string) => {
    setExpandedTaskIds(current => ({
      ...current,
      [taskId]: !(current[taskId] ?? true),
    }))
  }

  const handleCreateFolder = () => {
    if (!newFolderName.trim()) return

    addFolder({
      name: newFolderName.trim(),
      color: newFolderColor,
      type: "templates",
    })

    setNewFolderName("")
    setNewFolderColor(TEMPLATE_FOLDER_COLORS[0].value)
    setShowFolderDialog(false)
  }

  const renderTask = (task: TemplateTask, depth = 0) => {
    const hasChildren = task.children.length > 0
    const isExpanded = expandedTaskIds[task.id] ?? true

    return (
      <div key={task.id}>
        <TemplateTaskRow
          task={task}
          depth={depth}
          hasChildren={hasChildren}
          isExpanded={isExpanded}
          onToggleExpanded={() => toggleExpanded(task.id)}
          onTitleChange={(value) => updateTemplateTask(task.id, { title: value })}
          onDurationChange={(value) => {
            const safeValue = Number.isNaN(value) ? undefined : value
            updateTemplateTask(task.id, {
              duration: safeValue,
              timer: task.timer && !task.timer.isRunning && safeValue && safeValue > 0
                ? {
                    ...task.timer,
                    duration: safeValue * 60,
                  }
                : safeValue && safeValue > 0
                  ? task.timer
                  : undefined,
            })
          }}
          onToggleComplete={() => toggleTemplateTaskComplete(task.id)}
          onAddSubtask={() => {
            addTemplateTask(task.id, { title: "Subtask" })
            setExpandedTaskIds(current => ({ ...current, [task.id]: true }))
          }}
          onDuplicate={() => duplicateTemplateTask(task.id)}
          onDelete={() => {
            if (selectedTemplateId === task.id) {
              setSelectedTemplateId(null)
            }
            deleteTemplateTask(task.id)
          }}
          onStart={(minutes) => startTemplateTimer(task.id, minutes)}
        />

        {hasChildren && isExpanded ? (
          <div className="mt-1">
            {task.children.map(child => renderTask(child, depth + 1))}
          </div>
        ) : null}
      </div>
    )
  }

  const renderTemplateCard = (task: TemplateTask, index: number) => (
    <div
      key={task.id}
      className={cn(
        "group relative rounded-3xl border p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md",
        TEMPLATE_CARD_CLASSES[index % TEMPLATE_CARD_CLASSES.length]
      )}
    >
      <button
        type="button"
        onClick={() => setSelectedTemplateId(task.id)}
        className="flex w-full items-start justify-between gap-3 text-left"
      >
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">{task.title}</p>
        </div>
      </button>

      <div className="absolute right-3 top-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setSelectedTemplateId(task.id)}>
              Open
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => duplicateTemplateTask(task.id)}>
              Duplicate
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <div className="px-2 py-1.5">
              <Label className="text-xs text-muted-foreground">Folder</Label>
              <select
                className="mt-1 w-full rounded-md border bg-background px-2 py-1 text-sm"
                value={task.folderId ?? ""}
                onChange={(e) => updateTemplateTask(task.id, { folderId: e.target.value || undefined })}
              >
                <option value="">Standalone</option>
                {folders.map(folder => (
                  <option key={folder.id} value={folder.id}>
                    {folder.name}
                  </option>
                ))}
              </select>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive"
              onClick={() => {
                if (selectedTemplateId === task.id) {
                  setSelectedTemplateId(null)
                }
                deleteTemplateTask(task.id)
              }}
            >
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )

  if (selectedTemplate) {
    return (
      <div className="space-y-4 p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => setSelectedTemplateId(null)}>
              <ArrowLeft className="mr-1 h-4 w-4" />
              Back
            </Button>
            <div>
              <h2 className="text-lg font-semibold">{selectedTemplate.title}</h2>
              <p className="text-sm text-muted-foreground">
                Parent task, subtasks, and timer setup
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              className="h-9 rounded-md border bg-background px-3 text-sm"
              value={selectedTemplate.folderId ?? ""}
              onChange={(e) => updateTemplateTask(selectedTemplate.id, { folderId: e.target.value || undefined })}
            >
              <option value="">Standalone</option>
              {folders.map(folder => (
                <option key={folder.id} value={folder.id}>
                  {folder.name}
                </option>
              ))}
            </select>

            <Button variant="outline" onClick={() => duplicateTemplateTask(selectedTemplate.id)}>
              Duplicate
            </Button>
          </div>
        </div>

        <div className="rounded-3xl border bg-card/80 p-4 shadow-sm">
          {renderTask(selectedTemplate)}
        </div>
      </div>
    )
  }

  if (selectedFolder) {
    return (
      <div className="space-y-4 p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => setSelectedFolderId(null)}>
              <ArrowLeft className="mr-1 h-4 w-4" />
              Back
            </Button>
            <div className="flex items-center gap-2">
              <div className={cn("h-3 w-3 rounded-full", selectedFolder.color || "bg-violet-500")} />
              <div>
                <h2 className="text-lg font-semibold">{selectedFolder.name}</h2>
                <p className="text-sm text-muted-foreground">
                  {folderTemplates.length} template{folderTemplates.length === 1 ? "" : "s"}
                </p>
              </div>
            </div>
          </div>

          <Button
            onClick={() => addTemplateTask(null, { title: "New Template", folderId: selectedFolder.id })}
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Template
          </Button>
        </div>

        {folderTemplates.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {folderTemplates.map(renderTemplateCard)}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed p-10 text-center text-muted-foreground">
            No templates in this folder yet
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Templates</h2>
          <p className="text-sm text-muted-foreground">
            Standalone cards or folders for grouped templates
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setShowFolderDialog(true)}>
            <Folder className="mr-2 h-4 w-4" />
            Add Folder
          </Button>
          <Button onClick={() => addTemplateTask(null, { title: "New Template" })}>
            <Plus className="mr-2 h-4 w-4" />
            Add Template
          </Button>
        </div>
      </div>

      {folders.length > 0 ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <FolderOpen className="h-4 w-4 text-muted-foreground" />
            Folders
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {folders.map((folder) => {
              const templateCount = rootTemplates.filter(task => task.folderId === folder.id).length

              return (
                <div
                  key={folder.id}
                  className="group relative rounded-3xl border bg-card p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedFolderId(folder.id)}
                    className="flex w-full items-start justify-between gap-3 text-left"
                  >
                    <div className="min-w-0">
                      <div className="mb-3 flex items-center gap-2">
                        <div className={cn("h-3 w-3 rounded-full", folder.color || "bg-violet-500")} />
                        <Folder className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <p className="truncate text-sm font-semibold text-foreground">{folder.name}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {templateCount} template{templateCount === 1 ? "" : "s"}
                      </p>
                    </div>
                  </button>

                  <div className="absolute right-3 top-3">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setSelectedFolderId(folder.id)}>
                          Open
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => {
                            if (selectedFolderId === folder.id) {
                              setSelectedFolderId(null)
                            }
                            deleteFolder(folder.id)
                          }}
                        >
                          Delete Folder
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : null}

      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          <span>Standalone Templates</span>
        </div>

        {standaloneTemplates.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {standaloneTemplates.map(renderTemplateCard)}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed p-10 text-center text-muted-foreground">
            No standalone templates yet
          </div>
        )}
      </div>

      <Dialog open={showFolderDialog} onOpenChange={setShowFolderDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New Template Folder</DialogTitle>
            <DialogDescription>
              Create an optional folder for grouping template cards.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="template-folder-name">Name</Label>
              <Input
                id="template-folder-name"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="e.g., Morning routines"
              />
            </div>

            <div className="space-y-2">
              <Label>Color</Label>
              <div className="flex gap-2">
                {TEMPLATE_FOLDER_COLORS.map(color => (
                  <button
                    key={color.value}
                    type="button"
                    onClick={() => setNewFolderColor(color.value)}
                    className={cn(
                      "h-8 w-8 rounded-full border-2 border-transparent",
                      color.value,
                      newFolderColor === color.value && "ring-2 ring-primary ring-offset-2"
                    )}
                    aria-label={color.name}
                  />
                ))}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowFolderDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateFolder} disabled={!newFolderName.trim()}>
              Create Folder
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
