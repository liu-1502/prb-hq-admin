import { asset } from "~/lib/asset";

/**
 * The sign-in screens (sign in, forgot, reset, invite): still one centred
 * card, now on the brand. The whole page is the till's brand panel —
 * #0b5144 with its faint white rings — with the mark in a white disc, the
 * brand and "HQ Admin" above the card, so nobody mistakes this for the till.
 * A line under the card says who signs in here.
 */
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
    <main className="auth-band flex min-h-svh flex-col items-center px-4 py-10">
      <div className="my-auto flex w-full max-w-[400px] flex-col items-center gap-6">
        <header className="flex flex-col items-center gap-3 text-center text-on-accent">
          <span className="grid size-18 place-items-center rounded-full bg-surface">
            <img
              src={asset("img/brand-logo.png")}
              alt=""
              width={52}
              height={52}
              className="size-13 object-contain"
            />
          </span>
          <div className="flex flex-col items-center">
            <p className="text-2xl leading-8 font-semibold tracking-tight">PappaRich</p>
            <p className="text-sm leading-5 text-on-accent/76">HQ Admin</p>
          </div>
        </header>
        <section className="w-full rounded-2xl bg-surface p-6 shadow-modal sm:p-8">
          <h1 className="text-xl leading-7 font-semibold text-ink-heading">{title}</h1>
          {description !== null && (
            <p className="mt-1 text-sm leading-5 text-ink-secondary">{description}</p>
          )}
          <div className="mt-6">{children}</div>
        </section>
        <p className="max-w-[40ch] text-center text-xs leading-4 text-on-accent/76">
          For HQ staff. Outlet staff sign in on the till.
        </p>
      </div>
    </main>
  );
}
