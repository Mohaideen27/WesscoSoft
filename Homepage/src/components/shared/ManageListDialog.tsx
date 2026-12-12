import { useState } from "react"
import { Check, Pencil, Plus, Trash2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"

export interface ManagedItem {
  id: string
  name: string
}

interface ManageListDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  itemLabel: string
  items: ManagedItem[]
  onAdd: (name: string) => Promise<void> | void
  onRename: (id: string, name: string) => Promise<void> | void
  onRemove: (id: string) => Promise<void> | void
}

export function ManageListDialog({
  open,
  onOpenChange,
  title,
  description,
  itemLabel,
  items,
  onAdd,
  onRename,
  onRemove,
}: ManageListDialogProps) {
  const [newName, setNewName] = useState("")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState("")
  const [busy, setBusy] = useState(false)

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim() || busy) return
    setBusy(true)
    try {
      await onAdd(newName.trim())
      setNewName("")
    } finally {
      setBusy(false)
    }
  }

  const startEdit = (item: ManagedItem) => {
    setEditingId(item.id)
    setEditingName(item.name)
  }

  const commitEdit = async (id: string) => {
    if (busy) return
    setBusy(true)
    try {
      if (editingName.trim()) {
        await onRename(id, editingName.trim())
      }
      setEditingId(null)
      setEditingName("")
    } finally {
      setBusy(false)
    }
  }

  const handleRemove = async (id: string) => {
    if (busy) return
    setBusy(true)
    try {
      await onRemove(id)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleAdd} className="flex gap-2">
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={`Add new ${itemLabel.toLowerCase()}...`}
            disabled={busy}
          />
          <Button type="submit" disabled={busy} className="shrink-0 gap-1.5">
            <Plus className="size-4" />
            Add
          </Button>
        </form>

        <div className="mt-2 max-h-72 space-y-2 overflow-y-auto pr-1">
          {items.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No {itemLabel.toLowerCase()}s added yet.
            </p>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-lg border bg-muted/20 px-3 py-2"
              >
                {editingId === item.id ? (
                  <>
                    <Input
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      className="h-8 flex-1"
                      disabled={busy}
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault()
                          void commitEdit(item.id)
                        } else if (e.key === "Escape") {
                          setEditingId(null)
                        }
                      }}
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => void commitEdit(item.id)}
                      aria-label="Confirm rename"
                    >
                      <Check className="size-4 text-emerald-600" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => setEditingId(null)}
                      aria-label="Cancel rename"
                    >
                      <X className="size-4" />
                    </Button>
                  </>
                ) : (
                  <>
                    <span className="truncate text-sm font-medium">{item.name}</span>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        disabled={busy}
                        onClick={() => startEdit(item)}
                        aria-label={`Rename ${item.name}`}
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        disabled={busy}
                        onClick={() => void handleRemove(item.id)}
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="size-3.5 text-destructive" />
                      </Button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
