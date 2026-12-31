'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { useStore } from '@/hooks/useStore'

interface RequireAuthProps {
  /** Page to return to after signing in. */
  redirectTo: string
  /** Shown until the session is known and while guests are redirected. */
  fallback: ReactNode
  children: ReactNode
}

/** Client-side page guard: a static export has no server to check the session. */
export function RequireAuth({
  redirectTo,
  fallback,
  children,
}: RequireAuthProps) {
  const router = useRouter()
  const { isAuthenticated, isAuthLoading } = useStore()

  const wasAuthenticated = useRef(false)

  useEffect(() => {
    if (isAuthenticated) {
      wasAuthenticated.current = true
    } else if (!isAuthLoading) {
      // Logging out on a protected page goes home; arriving as a guest asks to sign in.
      router.replace(
        wasAuthenticated.current ? '/' : `/auth?redirect=${redirectTo}`,
      )
    }
  }, [isAuthLoading, isAuthenticated, redirectTo, router])

  return isAuthenticated ? children : fallback
}
