import { useEffect } from "react";
import { Navigate, useSearchParams } from "react-router";

import { useAssistantPanel } from "~/lib/assistant-panel";

/**
 * The Assistant is a chat card over the page, not a page: an old link to
 * `/assistant` opens it on the home page. Its log is a page of its own, so
 * `/assistant?tab=activity` goes there.
 */
export default function Assistant() {
  const [params] = useSearchParams();
  const show = useAssistantPanel((s) => s.show);
  const activity = params.get("tab") === "activity";
  useEffect(() => {
    if (!activity) show();
  }, [show, activity]);
  return <Navigate replace to={activity ? "/assistant/activity" : "/"} />;
}
