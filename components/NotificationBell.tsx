'use client'

import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Bell, CheckCheck, AlertTriangle, Clock, MessageSquare, ArrowUpRight } from 'lucide-react'
import { getUnreadCount, getNotifications, markAsRead, markAllAsRead } from '@/app/actions/notifications'
import { Notification } from '@/lib/types'
import { formatRelative } from '@/lib/utils/date'
import Link from 'next/link'

const TYPE_ICONS: Record<string, typeof Bell> = {
  assignment_reminder: Clock,
  fridge_urgent: AlertTriangle,
  route_note: MessageSquare,
  handoff: ArrowUpRight,
}

const TYPE_COLORS: Record<string, string> = {
  assignment_reminder: 'text-blue-600',
  fridge_urgent: 'text-red-600',
  route_note: 'text-green-600',
  handoff: 'text-purple-600',
}

function getNotificationLink(notification: Notification): string | null {
  const meta = notification.meta as Record<string, string> | null
  if (!meta) return null

  switch (notification.type) {
    case 'assignment_reminder':
      return meta.assignmentId ? `/volunteer/route/${meta.assignmentId}` : null
    case 'fridge_urgent':
      return meta.fridgeId ? `/fridge/${meta.fridgeId}` : null
    case 'route_note':
      return '/volunteer/routes'
    case 'handoff':
      return meta.assignmentId ? `/volunteer/route/${meta.assignmentId}` : null
    default:
      return null
  }
}

export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(false)

  const fetchCount = useCallback(async () => {
    const count = await getUnreadCount()
    setUnreadCount(count)
  }, [])

  useEffect(() => {
    fetchCount()
    const interval = setInterval(fetchCount, 30000)
    return () => clearInterval(interval)
  }, [fetchCount])

  async function loadNotifications() {
    setLoading(true)
    try {
      const result = await getNotifications(30, 0)
      setNotifications(result.notifications as Notification[])
    } finally {
      setLoading(false)
    }
  }

  async function handleOpen(isOpen: boolean) {
    setOpen(isOpen)
    if (isOpen) {
      await loadNotifications()
    }
  }

  async function handleMarkAsRead(notificationId: string) {
    await markAsRead(notificationId)
    setNotifications(prev =>
      prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
    )
    setUnreadCount(prev => Math.max(0, prev - 1))
  }

  async function handleMarkAllRead() {
    await markAllAsRead()
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
    setUnreadCount(0)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <Badge className="absolute -top-1 -right-1 h-5 min-w-5 flex items-center justify-center p-0 text-xs">
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md max-h-[80vh] flex flex-col">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>Notifications</DialogTitle>
            {unreadCount > 0 && (
              <Button variant="ghost" size="sm" onClick={handleMarkAllRead}>
                <CheckCheck className="w-4 h-4 mr-1" />
                Mark all read
              </Button>
            )}
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto -mx-6 px-6">
          {loading ? (
            <div className="py-8 text-center text-muted-foreground">Loading...</div>
          ) : notifications.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              No notifications yet
            </div>
          ) : (
            <div className="space-y-1">
              {notifications.map((notification) => {
                const Icon = TYPE_ICONS[notification.type] || Bell
                const colorClass = TYPE_COLORS[notification.type] || 'text-muted-foreground'
                const link = getNotificationLink(notification)

                const content = (
                  <div
                    className={`flex gap-3 p-3 rounded-lg transition-colors cursor-pointer ${
                      notification.read
                        ? 'opacity-60 hover:opacity-80'
                        : 'bg-secondary/50 hover:bg-secondary'
                    }`}
                    onClick={() => {
                      if (!notification.read) {
                        handleMarkAsRead(notification.id)
                      }
                      if (link) {
                        setOpen(false)
                      }
                    }}
                  >
                    <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${colorClass}`} />
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm ${notification.read ? '' : 'font-medium'}`}>
                        {notification.title}
                      </p>
                      {notification.body && (
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                          {notification.body}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatRelative(notification.created_at)}
                      </p>
                    </div>
                    {!notification.read && (
                      <div className="w-2 h-2 rounded-full bg-primary shrink-0 mt-2" />
                    )}
                  </div>
                )

                if (link) {
                  return (
                    <Link key={notification.id} href={link}>
                      {content}
                    </Link>
                  )
                }

                return <div key={notification.id}>{content}</div>
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
