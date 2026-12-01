import { EmptyState, ErrorState, LoadingRows } from "~/components/states";
import { useMe } from "~/mock/queries";

export function PermissionGate({
  permission,
  children,
}: {
  permission: string;
  children: React.ReactNode;
}) {
  const me = useMe();
  if (me.isPending)
    return <LoadingRows label="Checking your access…" rows={3} />;
  if (me.isError)
    return (
      <ErrorState
        title="Could not check your access."
        onRetry={() => void me.refetch()}
      />
    );
  if (me.data.permissions.includes(permission)) return <>{children}</>;
  return (
    <EmptyState
      title="You do not have access to this screen"
      description="Ask an HQ admin if you need it."
    />
  );
}
