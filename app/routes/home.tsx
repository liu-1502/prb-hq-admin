import { Navigate } from "react-router";

import { LoadingRows } from "~/components/states";
import { useMe } from "~/mock/queries";
import { NAV } from "~/shell/nav";

/**
 * There is no dashboard yet, so the console opens on the first sidebar entry
 * this user may open — Register closes, the daily queue, for anyone who can
 * review closes. The original opens on Outlets; that stays the fallback, as
 * the one screen every role can read.
 */
export default function Home() {
  const me = useMe();
  if (me.isPending) return <LoadingRows label="Loading…" rows={3} />;
  const permissions = me.data?.permissions ?? [];
  const first = NAV.flatMap((section) => section.items).find(
    (item) =>
      item.live &&
      (item.permission === null || permissions.includes(item.permission)),
  );
  return <Navigate replace to={first?.to ?? "/outlets"} />;
}
