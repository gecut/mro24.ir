'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useStore } from '@/hooks/useStore'
import { sanitizeRedirectPath } from '@/lib/phone'
import { AuthFlow } from './AuthFlow'

/** Sends visitors who arrive signed in to their target, otherwise shows the flow. */
export function AuthPageClient() {
  const router = useRouter()
  const { isAuthenticated, isAuthLoading } = useStore()
  const targetPath = sanitizeRedirectPath(
    useSearchParams().get('redirect'),
    '/dashboard',
  )

  // Decided once, when the session is first known: signing in here must not skip
  // the profile and password steps that AuthFlow shows afterwards.
  const [arrivedSignedIn, setArrivedSignedIn] = useState<boolean | null>(null)
  if (arrivedSignedIn === null && !isAuthLoading) {
    setArrivedSignedIn(isAuthenticated)
  }

  useEffect(() => {
    if (arrivedSignedIn) router.replace(targetPath)
  }, [arrivedSignedIn, router, targetPath])

  if (arrivedSignedIn) return null
  return <AuthFlow mode="page" redirectTo={targetPath} />
}
