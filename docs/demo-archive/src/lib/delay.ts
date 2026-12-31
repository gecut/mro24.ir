export const SKELETON_DELAY_MS = 500

/**
 * Temporary 500ms delay helper to preview route loading.tsx skeletons clearly.
 */
export function waitForSkeletonDelay(ms = SKELETON_DELAY_MS): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
