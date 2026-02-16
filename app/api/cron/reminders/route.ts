import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

async function handleReminders(request: NextRequest) {
  const cronSecret = request.headers.get('authorization')?.replace('Bearer ', '')

  if (!process.env.CRON_SECRET || cronSecret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    return NextResponse.json({ error: 'Missing Supabase config' }, { status: 500 })
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey)

  try {
    // Get tomorrow's date
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const tomorrowStr = tomorrow.toISOString().split('T')[0]

    // Find all claimed assignments for tomorrow
    const { data: assignments, error: assignmentError } = await supabase
      .from('route_assignment')
      .select(`
        id,
        volunteer_id,
        date,
        route (
          name
        )
      `)
      .eq('date', tomorrowStr)
      .eq('status', 'claimed')

    if (assignmentError) {
      console.error('Assignment query error:', assignmentError)
      return NextResponse.json({ error: 'Failed to query assignments' }, { status: 500 })
    }

    if (!assignments || assignments.length === 0) {
      return NextResponse.json({ message: 'No assignments for tomorrow', sent: 0 })
    }

    // Check for existing reminders to avoid duplicates
    const volunteerIds = assignments
      .filter(a => a.volunteer_id)
      .map(a => a.volunteer_id!)

    const { data: existingReminders } = await supabase
      .from('notification')
      .select('user_id, meta')
      .eq('type', 'assignment_reminder')
      .in('user_id', volunteerIds)
      .gte('created_at', new Date().toISOString().split('T')[0])

    const existingSet = new Set(
      (existingReminders || []).map(r => {
        const meta = r.meta as Record<string, unknown> | null
        return `${r.user_id}_${meta?.assignmentId || ''}`
      })
    )

    // Create reminder notifications
    const notifications = assignments
      .filter(a => {
        if (!a.volunteer_id) return false
        return !existingSet.has(`${a.volunteer_id}_${a.id}`)
      })
      .map(a => {
        const route = a.route as unknown as { name: string } | null
        const routeName = route?.name || 'your route'
        return {
          user_id: a.volunteer_id!,
          type: 'assignment_reminder' as const,
          title: `Reminder: ${routeName} tomorrow`,
          body: `You have a route check scheduled for ${routeName} tomorrow (${tomorrowStr}). Don't forget!`,
          meta: { assignmentId: a.id, date: tomorrowStr },
        }
      })

    if (notifications.length === 0) {
      return NextResponse.json({ message: 'All reminders already sent', sent: 0 })
    }

    const { error: insertError } = await supabase
      .from('notification')
      .insert(notifications)

    if (insertError) {
      console.error('Notification insert error:', insertError)
      return NextResponse.json({ error: 'Failed to create notifications' }, { status: 500 })
    }

    return NextResponse.json({
      message: `Sent ${notifications.length} reminders`,
      sent: notifications.length,
    })
  } catch (error) {
    console.error('Cron reminder error:', error)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  return handleReminders(request)
}

export async function POST(request: NextRequest) {
  return handleReminders(request)
}
