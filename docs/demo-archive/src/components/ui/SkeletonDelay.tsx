'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { SKELETON_DELAY_MS, waitForSkeletonDelay } from '@/lib/delay'
import { getDemoMode, SLOW_LATENCY_MS } from '@/lib/demo/network'

interface SkeletonDelayProps {
  skeleton: ReactNode
  children: ReactNode
}

/**
 * Shows the page skeleton for SKELETON_DELAY_MS on every visit. It runs in the
 * browser because a delay in a server component only slows down a static build.
 */
export function SkeletonDelay({ skeleton, children }: SkeletonDelayProps) {
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    let isActive = true
    const delay = getDemoMode() === 'slow' ? SLOW_LATENCY_MS : SKELETON_DELAY_MS
    void waitForSkeletonDelay(delay).then(() => {
      if (isActive) setIsReady(true)
    })
    return () => {
      isActive = false
    }
  }, [])

  return isReady ? children : skeleton
}
