'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function getUnreadCount() {
  const supabase = await createClient()

  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) {
    return 0
  }

  const { count, error } = await supabase
    .from('notification')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('read', false)

  if (error) {
    console.error('Unread count error:', error)
    return 0
  }

  return count || 0
}

export async function getNotifications(limit: number = 20, offset: number = 0) {
  const supabase = await createClient()

  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) {
    return { notifications: [], error: 'Not authenticated' }
  }

  const { data: notifications, error } = await supabase
    .from('notification')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (error) {
    console.error('Notifications error:', error)
    return { notifications: [], error: 'Failed to load notifications' }
  }

  return { notifications: notifications || [] }
}

export async function markAsRead(notificationId: string) {
  const supabase = await createClient()

  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) {
    return { success: false, error: 'Not authenticated' }
  }

  const { error } = await supabase
    .from('notification')
    .update({ read: true })
    .eq('id', notificationId)
    .eq('user_id', user.id)

  if (error) {
    console.error('Mark read error:', error)
    return { success: false, error: 'Failed to mark as read' }
  }

  revalidatePath('/')
  return { success: true }
}

export async function markAllAsRead() {
  const supabase = await createClient()

  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) {
    return { success: false, error: 'Not authenticated' }
  }

  const { error } = await supabase
    .from('notification')
    .update({ read: true })
    .eq('user_id', user.id)
    .eq('read', false)

  if (error) {
    console.error('Mark all read error:', error)
    return { success: false, error: 'Failed to mark all as read' }
  }

  revalidatePath('/')
  return { success: true }
}
