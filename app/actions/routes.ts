'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function claimRoute(routeId: string, date: string) {
  const supabase = await createClient()
  
  // Get current user
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) {
    return { success: false, error: 'Not authenticated' }
  }

  // Check if user is volunteer or admin
  const { data: profile } = await supabase
    .from('profile')
    .select('role')
    .eq('user_id', user.id)
    .single()

  if (!profile || !['volunteer', 'admin'].includes(profile.role)) {
    return { success: false, error: 'Must be a volunteer to claim routes' }
  }

  // Check if route is already claimed for this date
  const { data: existing } = await supabase
    .from('route_assignment')
    .select('id')
    .eq('route_id', routeId)
    .eq('date', date)
    .single()

  if (existing) {
    return { success: false, error: 'Route already claimed for this date' }
  }

  const { data, error } = await supabase
    .from('route_assignment')
    .insert({
      route_id: routeId,
      date,
      volunteer_id: user.id,
      status: 'claimed',
    })
    .select()
    .single()

  if (error) {
    console.error('Claim error:', error)
    return { success: false, error: 'Failed to claim route' }
  }

  revalidatePath('/volunteer/routes')
  
  return { success: true, assignmentId: data.id }
}

export async function addRouteCheck(
  assignmentId: string,
  fridgeId: string,
  condition: string,
  note?: string
) {
  const supabase = await createClient()
  
  // Get current user
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) {
    return { success: false, error: 'Not authenticated' }
  }

  const { error } = await supabase
    .from('route_check')
    .insert({
      route_assignment_id: assignmentId,
      fridge_id: fridgeId,
      condition,
      note: note || null,
    })

  if (error) {
    console.error('Check error:', error)
    return { success: false, error: 'Failed to add check' }
  }

  revalidatePath(`/volunteer/route/${assignmentId}`)
  
  return { success: true }
}

export async function completeRouteAssignment(assignmentId: string) {
  const supabase = await createClient()
  
  // Get current user
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) {
    return { success: false, error: 'Not authenticated' }
  }

  const { error } = await supabase
    .from('route_assignment')
    .update({ status: 'completed' })
    .eq('id', assignmentId)
    .eq('volunteer_id', user.id)

  if (error) {
    console.error('Complete error:', error)
    return { success: false, error: 'Failed to complete route' }
  }

  revalidatePath(`/volunteer/route/${assignmentId}`)
  revalidatePath('/volunteer/routes')
  
  return { success: true }
}

export async function addRouteNote(routeId: string, body: string) {
  const supabase = await createClient()

  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) {
    return { success: false, error: 'Not authenticated' }
  }

  // Check role
  const { data: profile } = await supabase
    .from('profile')
    .select('role, display_name')
    .eq('user_id', user.id)
    .single()

  if (!profile || !['volunteer', 'admin'].includes(profile.role)) {
    return { success: false, error: 'Must be a volunteer to post notes' }
  }

  if (!body || body.trim().length === 0) {
    return { success: false, error: 'Note cannot be empty' }
  }

  if (body.length > 500) {
    return { success: false, error: 'Note must be 500 characters or less' }
  }

  const { error } = await supabase
    .from('route_note')
    .insert({
      route_id: routeId,
      author_id: user.id,
      body: body.trim(),
    })

  if (error) {
    console.error('Route note error:', error)
    return { success: false, error: 'Failed to post note' }
  }

  // Create notifications for other volunteers with assignments on this route
  const today = new Date().toISOString().split('T')[0]
  const { data: assignments } = await supabase
    .from('route_assignment')
    .select('volunteer_id')
    .eq('route_id', routeId)
    .eq('status', 'claimed')
    .gte('date', today)

  if (assignments && assignments.length > 0) {
    const otherVolunteers = assignments
      .filter(a => a.volunteer_id && a.volunteer_id !== user.id)
      .map(a => a.volunteer_id!)

    const uniqueVolunteers = [...new Set(otherVolunteers)]

    if (uniqueVolunteers.length > 0) {
      const notifications = uniqueVolunteers.map(volunteerId => ({
        user_id: volunteerId,
        type: 'route_note' as const,
        title: 'New route note',
        body: `${profile.display_name || 'A volunteer'}: ${body.trim().substring(0, 100)}${body.trim().length > 100 ? '...' : ''}`,
        meta: { routeId },
      }))

      await supabase.from('notification').insert(notifications)
    }
  }

  revalidatePath('/volunteer/routes')

  return { success: true }
}

export async function leaveHandoffNote(assignmentId: string, note: string) {
  const supabase = await createClient()

  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) {
    return { success: false, error: 'Not authenticated' }
  }

  if (note.length > 500) {
    return { success: false, error: 'Note must be 500 characters or less' }
  }

  const { error } = await supabase
    .from('route_assignment')
    .update({ handoff_note: note.trim() || null })
    .eq('id', assignmentId)
    .eq('volunteer_id', user.id)

  if (error) {
    console.error('Handoff note error:', error)
    return { success: false, error: 'Failed to save handoff note' }
  }

  revalidatePath('/volunteer/routes')
  revalidatePath(`/volunteer/route/${assignmentId}`)

  return { success: true }
}

export async function getRouteNotes(routeId: string, limit: number = 20, offset: number = 0) {
  const supabase = await createClient()

  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) {
    return { notes: [], error: 'Not authenticated' }
  }

  const { data: notes, error } = await supabase
    .from('route_note')
    .select(`
      *,
      author:profile!route_note_author_id_fkey (display_name)
    `)
    .eq('route_id', routeId)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (error) {
    console.error('Fetch route notes error:', error)
    return { notes: [], error: 'Failed to load notes' }
  }

  return { notes: notes || [] }
}

export async function getRouteNoteCount(routeId: string) {
  const supabase = await createClient()

  const { count, error } = await supabase
    .from('route_note')
    .select('*', { count: 'exact', head: true })
    .eq('route_id', routeId)

  if (error) {
    return 0
  }

  return count || 0
}

