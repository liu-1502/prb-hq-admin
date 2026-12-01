import { useSearchParams } from "react-router";
import type { Route } from "./+types/floor-plan";

import { FilterBar } from "~/components/filter-bar";
import { FloorPlanView } from "~/components/floor-plan";
import {
  EmptyState,
  ErrorState,
  LoadingRows,
  PageHeader,
} from "~/components/states";
import { Select } from "~/components/ui/select";
import { useMe, useOutlets } from "~/mock/queries";

export const meta: Route.MetaFunction = () => [
  { title: "Floor plan · PRB HQ Admin" },
];

function FloorPlanScreen() {
  const [params, setParams] = useSearchParams();
  const outletsQuery = useOutlets();
  const me = useMe();
  const canEdit = me.data?.permissions.includes("manage_outlets") ?? false;

  const outlets = (outletsQuery.data ?? []).filter((o) => !o.archived);
  // With no outlet in the URL, open one whose hub is enrolled: a floor plan is
  // set up on a device connected to the hub (NR-24), so that is the outlet
  // with a real room. The list order (E2E-TEST first) is the server's.
  const outlet =
    outlets.find((o) => o.id === params.get("outlet")) ??
    outlets.find((o) => o.hubEnrolledAt !== null) ??
    outlets[0] ??
    null;

  return (
    <section>
      <PageHeader
        title="Floor plan"
      />
      {outletsQuery.isPending ? (
        <LoadingRows label="Loading outlets…" />
      ) : outletsQuery.isError ? (
        <ErrorState
          title="Could not load outlets."
          onRetry={() => void outletsQuery.refetch()}
        />
      ) : outlet === null ? (
        <EmptyState
          title="No outlets yet"
          description="A floor plan belongs to an outlet. Add an outlet first."
        />
      ) : (
        <>
          <FilterBar>
            <Select
              label="Outlet"
              className="w-64"
              value={outlet.id}
              onChange={(next) =>
                setParams({ outlet: next }, { replace: true })
              }
              options={outlets.map((o) => ({ value: o.id, label: o.name }))}
            />
          </FilterBar>
          <FloorPlanView
            key={outlet.id}
            outlet={outlet}
            canEdit={canEdit}
          />
        </>
      )}
    </section>
  );
}

export default function FloorPlan() {
  return <FloorPlanScreen />;
}
