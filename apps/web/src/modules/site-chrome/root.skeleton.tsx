/** What stands before the frame of the shop is there: white, and screen readers hear that it loads. */
export function RootSkeleton() {
  return (
    <div className="min-h-svh" role="status">
      <span className="sr-only">در حال بارگذاری…</span>
    </div>
  );
}
