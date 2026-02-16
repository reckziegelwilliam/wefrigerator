'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { MessageSquare, Send, ChevronDown } from 'lucide-react'
import { addRouteNote, getRouteNotes } from '@/app/actions/routes'
import { toast } from 'sonner'
import { RouteNoteWithAuthor } from '@/lib/types'
import { formatRelative } from '@/lib/utils/date'

interface RouteNotesProps {
  routeId: string
  initialNotes?: RouteNoteWithAuthor[]
}

export function RouteNotes({ routeId, initialNotes = [] }: RouteNotesProps) {
  const [notes, setNotes] = useState<RouteNoteWithAuthor[]>(initialNotes)
  const [body, setBody] = useState('')
  const [posting, setPosting] = useState(false)
  const [loading, setLoading] = useState(false)
  const [hasMore, setHasMore] = useState(initialNotes.length >= 20)
  const [expanded, setExpanded] = useState(false)

  useEffect(() => {
    if (initialNotes.length === 0) {
      loadNotes()
    }
  }, [routeId])

  async function loadNotes(offset = 0) {
    setLoading(true)
    try {
      const result = await getRouteNotes(routeId, 20, offset)
      if (offset === 0) {
        setNotes(result.notes as RouteNoteWithAuthor[])
      } else {
        setNotes(prev => [...prev, ...(result.notes as RouteNoteWithAuthor[])])
      }
      setHasMore(result.notes.length >= 20)
    } catch {
      toast.error('Failed to load notes')
    } finally {
      setLoading(false)
    }
  }

  async function handlePost() {
    if (!body.trim()) return

    setPosting(true)
    try {
      const result = await addRouteNote(routeId, body.trim())
      if (result.success) {
        setBody('')
        toast.success('Note posted')
        await loadNotes()
      } else {
        toast.error(result.error || 'Failed to post note')
      }
    } catch {
      toast.error('An error occurred')
    } finally {
      setPosting(false)
    }
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <button
          type="button"
          className="flex items-center justify-between w-full"
          onClick={() => setExpanded(!expanded)}
        >
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageSquare className="w-4 h-4" />
            Route Notes
            {notes.length > 0 && (
              <span className="text-xs font-normal text-muted-foreground">
                ({notes.length})
              </span>
            )}
          </CardTitle>
          <ChevronDown
            className={`w-4 h-4 text-muted-foreground transition-transform ${
              expanded ? 'rotate-180' : ''
            }`}
          />
        </button>
      </CardHeader>

      {expanded && (
        <CardContent className="space-y-4">
          {/* Post new note */}
          <div className="flex gap-2">
            <Textarea
              placeholder="Leave a note for other volunteers..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={500}
              className="min-h-[60px] resize-none"
              rows={2}
            />
            <Button
              size="icon"
              onClick={handlePost}
              disabled={posting || !body.trim()}
              className="shrink-0 self-end"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>

          {/* Notes list */}
          {notes.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No notes yet. Be the first to leave one!
            </p>
          ) : (
            <div className="space-y-3">
              {notes.map((note) => (
                <div key={note.id} className="border rounded-lg p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium">
                      {note.author?.display_name || 'Unknown'}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatRelative(note.created_at)}
                    </span>
                  </div>
                  <p className="text-sm text-foreground">{note.body}</p>
                </div>
              ))}

              {hasMore && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full"
                  onClick={() => loadNotes(notes.length)}
                  disabled={loading}
                >
                  {loading ? 'Loading...' : 'Load more'}
                </Button>
              )}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
