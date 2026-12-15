import { Link } from "react-router";
import type { Route } from "./+types/missing";
import { EmptyState } from "~/components/states";

export const meta: Route.MetaFunction = () => [
  { title: "Not found · PRB HQ Admin" },
];

export default function Missing() {
  return (
    <EmptyState
      title="Page not found"
      description="This address does not match any screen in the HQ admin."
      action={
        <Link
          to="/outlets"
          className="text-sm font-medium text-accent-700 underline underline-offset-2"
        >
          Go to outlets
        </Link>
      }
    />
  );
}
