export function AuthCard({
  title,
  description = null,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-svh items-center justify-center bg-background p-4">
      <section className="w-full max-w-sm rounded-2xl border border-line-hair bg-surface p-6">
        <p className="text-sm font-semibold text-ink-muted">PRB HQ Admin</p>
        <h1 className="mt-1 text-xl font-semibold text-ink-heading">{title}</h1>
        {description !== null && (
          <p className="mt-1 text-sm text-ink-secondary">{description}</p>
        )}
        <div className="mt-5">{children}</div>
      </section>
    </main>
  );
}
