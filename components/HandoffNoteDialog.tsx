'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { MessageSquarePlus } from 'lucide-react'
import { leaveHandoffNote } from '@/app/actions/routes'
import { toast } from 'sonner'

interface HandoffNoteDialogProps {
  assignmentId: string
  existingNote?: string | null
}

export function HandoffNoteDialog({ assignmentId, existingNote }: HandoffNoteDialogProps) {
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState(existingNote || '')
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    setSaving(true)
    try {
      const result = await leaveHandoffNote(assignmentId, note)
      if (result.success) {
        toast.success('Handoff note saved')
        setOpen(false)
      } else {
        toast.error(result.error || 'Failed to save note')
      }
    } catch {
      toast.error('An error occurred')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 mt-1"
          onClick={(e) => e.stopPropagation()}
        >
          <MessageSquarePlus className="w-3 h-3" />
          {existingNote ? 'Edit handoff note' : 'Leave handoff note'}
        </button>
      </DialogTrigger>
      <DialogContent onClick={(e) => e.stopPropagation()}>
        <DialogHeader>
          <DialogTitle>Handoff Note</DialogTitle>
          <DialogDescription>
            Leave a note for the next volunteer who takes this route.
            They&apos;ll see it when starting their check.
          </DialogDescription>
        </DialogHeader>
        <Textarea
          placeholder="e.g. Key is under the mat, dairy section needs cleaning..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={500}
          rows={4}
        />
        <div className="flex gap-2 justify-end">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save Note'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
