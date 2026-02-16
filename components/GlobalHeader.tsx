'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { NotificationBell } from '@/components/NotificationBell'
import Link from 'next/link'

export function GlobalHeader() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then((result: { data: { user: unknown } }) => {
      setIsAuthenticated(!!result.data.user)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event: string, session: { user?: unknown } | null) => {
      setIsAuthenticated(!!session?.user)
    })

    return () => listener.subscription.unsubscribe()
  }, [])

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-12 items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2">
          <span className="font-bold text-lg">wefrigerator</span>
        </Link>
        {isAuthenticated && (
          <div className="flex items-center gap-2">
            <NotificationBell />
          </div>
        )}
      </div>
    </header>
  )
}
