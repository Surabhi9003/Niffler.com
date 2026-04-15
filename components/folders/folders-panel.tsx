"use client"

import { useState } from "react"
import { 
  Folder, 
  Plus, 
  MoreHorizontal, 
  Edit3, 
  Trash2,
  ChevronRight,
  ChevronDown,
  FolderOpen
} from "lucide-react"
import { useStore } from "@/lib/store"
import { Folder as FolderType } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

const FOLDER_COLORS = [
  { name: 'Green', value: 'bg-green-500' },
  { name: 'Blue', value: 'bg-blue-500' },
  { name: 'Purple', value: 'bg-purple-500' },
  { name: 'Orange', value: 'bg-orange-500' },
  { name: 'Red', value: 'bg-red-500' },
  { name: 'Yellow', value: 'bg-yellow-500' },
]

export function FoldersPanel() {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set())
  const [showNewDialog, setShowNewDialog] = useState(false)
  const [editingFolder, setEditingFolder] = useState<FolderType | null>(null)
  const [newFolderName, setNewFolderName] = useState('')
  const [newFolderColor, setNewFolderColor] = useState('bg-green-500')

  const folders = useStore(state => state.folders)
  const dailyRecords = useStore(state => state.dailyRecords)
  const ongoingTasks = useStore(state => state.ongoingTasks)
  const { addFolder, updateFolder, deleteFolder } = useStore()

  const toggleExpanded = (folderId: string) => {
    const newExpanded = new Set(expandedFolders)
    if (newExpanded.has(folderId)) {
      newExpanded.delete(folderId)
    } else {
      newExpanded.add(folderId)
    }
    setExpandedFolders(newExpanded)
  }

  const handleCreateFolder = () => {
    if (!newFolderName.trim()) return
    
    addFolder({
      name: newFolderName.trim(),
      color: newFolderColor,
      type: 'mixed'
    })
    
    setNewFolderName('')
    setShowNewDialog(false)
  }

  const handleUpdateFolder = () => {
    if (!editingFolder || !newFolderName.trim()) return
    
    updateFolder(editingFolder.id, {
      name: newFolderName.trim(),
      color: newFolderColor
    })
    
    setEditingFolder(null)
    setNewFolderName('')
  }

  const openEditDialog = (folder: FolderType) => {
    setEditingFolder(folder)
    setNewFolderName(folder.name)
    setNewFolderColor(folder.color || 'bg-green-500')
  }

  const getItemsInFolder = (folderId: string) => {
    const dailyCount = Object.values(dailyRecords).filter(r => r.folderId === folderId).length
    const ongoingCount = ongoingTasks.filter(t => t.folderId === folderId).length
    return dailyCount + ongoingCount
  }

  const rootFolders = folders.filter(f => !f.parentId)

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Folder className="h-5 w-5 text-primary" />
          <div>
            <h3 className="font-semibold text-foreground">Folders</h3>
            <p className="text-xs text-muted-foreground">
              {folders.length} folder{folders.length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
      </div>

      {/* Folder list */}
      <div className="space-y-1">
        {rootFolders.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Folder className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm">No folders yet</p>
            <p className="text-xs">Create folders to organize your work</p>
          </div>
        ) : (
          rootFolders.map((folder) => {
            const isExpanded = expandedFolders.has(folder.id)
            const itemCount = getItemsInFolder(folder.id)
            const childFolders = folders.filter(f => f.parentId === folder.id)
            
            return (
              <div key={folder.id}>
                <div className="flex items-center gap-2 p-2 rounded-lg hover:bg-accent transition-colors group">
                  <button
                    onClick={() => toggleExpanded(folder.id)}
                    className="text-muted-foreground"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </button>
                  
                  <div className={cn("w-3 h-3 rounded-sm", folder.color || 'bg-green-500')} />
                  
                  {isExpanded ? (
                    <FolderOpen className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <Folder className="h-4 w-4 text-muted-foreground" />
                  )}
                  
                  <span className="flex-1 text-sm font-medium">{folder.name}</span>
                  
                  <span className="text-xs text-muted-foreground">
                    {itemCount} item{itemCount !== 1 ? 's' : ''}
                  </span>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100"
                      >
                        <MoreHorizontal className="h-3 w-3" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => openEditDialog(folder)}>
                        <Edit3 className="h-4 w-4 mr-2" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => deleteFolder(folder.id)}
                        className="text-destructive"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {/* Child folders */}
                {isExpanded && childFolders.length > 0 && (
                  <div className="ml-6 mt-1 space-y-1">
                    {childFolders.map((child) => (
                      <div 
                        key={child.id}
                        className="flex items-center gap-2 p-2 rounded-lg hover:bg-accent transition-colors group"
                      >
                        <div className={cn("w-3 h-3 rounded-sm", child.color || 'bg-green-500')} />
                        <Folder className="h-4 w-4 text-muted-foreground" />
                        <span className="flex-1 text-sm">{child.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {getItemsInFolder(child.id)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* Add button */}
      <Button
        variant="outline"
        onClick={() => setShowNewDialog(true)}
        className="w-full border-dashed hover:border-primary hover:bg-primary/5"
      >
        <Plus className="h-4 w-4 mr-2" />
        Add Folder
      </Button>

      {/* New folder dialog */}
      <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New Folder</DialogTitle>
            <DialogDescription>
              Create a folder to organize your tasks and goals
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="folder-name">Name</Label>
              <Input
                id="folder-name"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="e.g., April Work"
              />
            </div>

            <div className="space-y-2">
              <Label>Color</Label>
              <div className="flex gap-2">
                {FOLDER_COLORS.map((color) => (
                  <button
                    key={color.value}
                    onClick={() => setNewFolderColor(color.value)}
                    className={cn(
                      "w-8 h-8 rounded-lg transition-all",
                      color.value,
                      newFolderColor === color.value && "ring-2 ring-offset-2 ring-primary"
                    )}
                  />
                ))}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNewDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateFolder} disabled={!newFolderName.trim()}>
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit folder dialog */}
      <Dialog open={!!editingFolder} onOpenChange={() => setEditingFolder(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Folder</DialogTitle>
            <DialogDescription>
              Update folder name and color
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-folder-name">Name</Label>
              <Input
                id="edit-folder-name"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Color</Label>
              <div className="flex gap-2">
                {FOLDER_COLORS.map((color) => (
                  <button
                    key={color.value}
                    onClick={() => setNewFolderColor(color.value)}
                    className={cn(
                      "w-8 h-8 rounded-lg transition-all",
                      color.value,
                      newFolderColor === color.value && "ring-2 ring-offset-2 ring-primary"
                    )}
                  />
                ))}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingFolder(null)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateFolder} disabled={!newFolderName.trim()}>
              Update
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
