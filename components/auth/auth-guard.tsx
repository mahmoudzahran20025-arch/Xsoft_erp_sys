'use client'

/**
 * AuthGuard Component
 * 
 * Blocks child rendering until authentication is resolved.
 * Shows loading state during auth check, redirects on error.
 */

import { useAuth } from '@/lib/providers/auth-provider'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { Skeleton } from '@/components/ui/skeleton'

interface AuthGuardProps {
    children: React.ReactNode
    /**
     * If true, redirects to sign-in on auth failure.
     * If false, just shows an error state.
     */
    redirectOnFailure?: boolean
}

function AuthLoadingSkeleton() {
    return (
        <div className="min-h-screen bg-background p-8">
            <div className="space-y-6">
                {/* Header skeleton */}
                <div className="flex items-center justify-between">
                    <Skeleton className="h-10 w-48" />
                    <Skeleton className="h-10 w-32" />
                </div>

                {/* Stats cards skeleton */}
                <div className="grid gap-4 md:grid-cols-4">
                    {[...Array(4)].map((_, i) => (
                        <Skeleton key={i} className="h-28 rounded-xl" />
                    ))}
                </div>

                {/* Content skeleton */}
                <Skeleton className="h-64 w-full rounded-xl" />
            </div>
        </div>
    )
}

export function AuthGuard({ children, redirectOnFailure = true }: AuthGuardProps) {
    const { user, isLoading, isError, error } = useAuth()
    const router = useRouter()

    useEffect(() => {
        // DISABLED: Redirect was causing infinite loop with Clerk
        // The error state will be shown instead
        if (!isLoading && isError && redirectOnFailure) {
            console.warn('[AuthGuard] Auth failed (NOT redirecting to prevent loop):', error)
            // router.push('/sign-in')  // DISABLED
        }
    }, [isLoading, isError, redirectOnFailure, error, router])

    // Show loading skeleton while auth is being resolved
    if (isLoading) {
        return <AuthLoadingSkeleton />
    }

    // If there's an error, show error state (regardless of redirectOnFailure)
    if (isError) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="text-center space-y-4 p-8 max-w-md">
                    <h1 className="text-2xl font-bold text-destructive">Authentication Error</h1>
                    <p className="text-muted-foreground">{error || 'Failed to authenticate'}</p>
                    <p className="text-sm text-muted-foreground">
                        If you are logged in but still see this error, it may be a server issue.
                    </p>
                    <button
                        onClick={() => window.location.reload()}
                        className="px-4 py-2 bg-primary text-primary-foreground rounded-md"
                    >
                        Retry
                    </button>
                </div>
            </div>
        )
    }

    // If no user and not loading, show Unauthenticated state (instead of infinite loading)
    if (!user && !isLoading) {
        return (
            <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 space-y-4">
                <div className="text-center space-y-2">
                    <h1 className="text-2xl font-bold">Session Expired</h1>
                    <p className="text-muted-foreground">Please sign in to continue.</p>
                </div>
                <button
                    onClick={() => router.push('/sign-in')}
                    className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
                >
                    Sign In
                </button>
            </div>
        )
    }

    // User is authenticated, render children
    return <>{children}</>
}
