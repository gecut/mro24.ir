import { Suspense } from 'react'
import { AuthPageClient } from '@/components/features/auth/AuthPageClient'

export default function AuthPage() {
  return (
    <Suspense>
      <AuthPageClient />
    </Suspense>
  )
}
