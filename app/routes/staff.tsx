import { DatePicker } from "~/components/ui/date-picker";
import { useDeferredValue, useState } from "react";
import {
  CheckIcon,
  EllipsisIcon,
  XIcon,
} from "lucide-react";
import type { Route } from "./+types/staff";

import { FilterBar, SearchInput } from "~/components/filter-bar";
import { TablePagination } from "~/components/pagination";
import { Panel } from "~/components/panel";
import { PermissionGate } from "~/components/permission-gate";
import {
  EmptyState,
  ErrorState,
  LoadingRows,
  PageHeader,
} from "~/components/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/table";
import { StatusBadge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Field } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "~/components/ui/menu";
import { Select } from "~/components/ui/select";
import { Tabs, TabsList, TabsPanel, TabsTab } from "~/components/ui/tabs";
import { Textarea } from "~/components/ui/textarea";
import { toast } from "~/components/ui/toast";
import { formatDate } from "~/lib/format";
import { usePending } from "~/lib/pending";
import { useMe, useOutlets, useRoles, useStaff } from "~/mock/queries";
import type { Outlet, PinState, Role, RoleAssignment, Staff } from "~/mock/types";

export const meta: Route.MetaFunction = () => [
  { title: "Staff & roles · PRB HQ Admin" },
];

const ALL = "all";

function roleLabel(
  assignment: RoleAssignment,
  roles: Role[],
  outlets: Outlet[],
) {
  const role = roles.find((r) => r.id === assignment.roleId)?.name ?? assignment.roleId;
  if (assignment.outletId === null) return role;
  const outlet =
    outlets.find((o) => o.id === assignment.outletId)?.name ?? assignment.outletId;
  return `${role} · ${outlet}`;
}

function StatusCell({ status }: { status: Staff["status"] }) {
  return status === "active" ? (
    <StatusBadge tone="success">Active</StatusBadge>
  ) : (
    <StatusBadge tone="neutral">Suspended</StatusBadge>
  );
}

function PinCell({ state }: { state: PinState }) {
  switch (state) {
    case "set":
      return <StatusBadge tone="success">Set</StatusBadge>;
    case "reset_required":
      return <StatusBadge tone="warning">New PIN needed</StatusBadge>;
    case "locked":
      return <StatusBadge tone="error">Locked</StatusBadge>;
    case "none":
      return <span className="text-ink-muted">No PIN</span>;
  }
}

type DialogState =
  | { kind: "create" }
  | { kind: "edit"; member: Staff }
  | { kind: "access"; member: Staff }
  | { kind: "action"; action: ActionKind; member: Staff };

type ActionKind =
  | "pinReset"
  | "pinUnlock"
  | "inviteResend"
  | "suspend"
  | "reactivate";

function actionCopy(action: ActionKind, name: string) {
  switch (action) {
    case "suspend":
      return {
        title: `Suspend ${name}?`,
        description:
          "They are signed out and cannot sign in at the till or the HQ console until reactivated.",
        confirm: "Suspend",
        pending: "Suspending…",
        destructive: true,
      };
    case "reactivate":
      return {
        title: `Reactivate ${name}?`,
        description: "They can sign in again with the roles they hold.",
        confirm: "Reactivate",
        pending: "Reactivating…",
        destructive: false,
      };
    case "pinReset":
      return {
        title: `Reset the PIN of ${name}?`,
        description:
          "The current PIN stops working. The next PIN they enter at the till becomes their new PIN.",
        confirm: "Reset PIN",
        pending: "Resetting…",
        destructive: true,
      };
    case "pinUnlock":
      return {
        title: `Unlock the PIN of ${name}?`,
        description:
          "The lock from too many wrong PINs is removed. The PIN stays the same.",
        confirm: "Unlock PIN",
        pending: "Unlocking…",
        destructive: false,
      };
    case "inviteResend":
      return {
        title: `Send the invite to ${name} again?`,
        description:
          "A new invite link goes to their email. The earlier link stops working.",
        confirm: "Send invite",
        pending: "Sending…",
        destructive: false,
      };
  }
}

function RowActions({
  member,
  own,
  canPins,
  onOpen,
}: {
  member: Staff;
  own: boolean;
  canPins: boolean;
  onOpen: (dialog: DialogState) => void;
}) {
  const hasOutletRole = member.roles.some((r) => r.outletId !== null);
  const hasHqRole = member.roles.some((r) => r.outletId === null);
  const action = (kind: ActionKind) => () =>
    onOpen({ kind: "action", action: kind, member });

  return (
    <Menu>
      <MenuTrigger
        // A row's "more" menu: in a card it sits icon-only at the top right.
        data-row-menu="true"
        aria-label={`Actions for ${member.fullName}`}
        className="-my-1.5 inline-flex size-8 cursor-pointer items-center justify-center rounded-xl border border-line-control bg-surface text-ink-strong hover:bg-accent-tint-97 focus-visible:focus-ring data-popup-open:bg-accent-tint-97"
      >
        <EllipsisIcon size={18} />
      </MenuTrigger>
      <MenuContent align="end">
        <MenuItem onClick={() => onOpen({ kind: "edit", member })}>
          Edit details
        </MenuItem>
        {!own && (
          <MenuItem onClick={() => onOpen({ kind: "access", member })}>
            Change roles
          </MenuItem>
        )}
        {canPins && hasOutletRole && member.pinState !== "none" && (
          <MenuItem onClick={action("pinReset")}>Reset PIN</MenuItem>
        )}
        {canPins && member.pinState === "locked" && (
          <MenuItem onClick={action("pinUnlock")}>Unlock PIN</MenuItem>
        )}
        {hasHqRole && !member.hasHqLogin && (
          <MenuItem onClick={action("inviteResend")}>Send invite again</MenuItem>
        )}
        {!own && <MenuSeparator />}
        {!own && member.status === "active" && (
          <MenuItem variant="danger" onClick={action("suspend")}>
            Suspend
          </MenuItem>
        )}
        {!own && member.status === "suspended" && (
          <MenuItem onClick={action("reactivate")}>Reactivate</MenuItem>
        )}
      </MenuContent>
    </Menu>
  );
}

type Draft = {
  fullName: string;
  employeeCode: string;
  email: string;
  phone: string;
  roleId: string;
  outletId: string;
  expiresAt: string;
};

function toDraft(member: Staff | null): Draft {
  return {
    fullName: member?.fullName ?? "",
    employeeCode: member?.employeeCode ?? "",
    email: member?.email ?? "",
    phone: member?.phone ?? "",
    roleId: "",
    outletId: "",
    expiresAt: member?.expiresAt ?? "",
  };
}

/** The PRD gives technician accounts an expiry date; other roles have none. */
function isTechnician(role: Role | null) {
  return role !== null && /technician/i.test(role.name);
}

function validate(draft: Draft, creating: boolean, role: Role | null) {
  const email = draft.email.trim();
  const employeeCode = draft.employeeCode.trim();
  return {
    fullName: draft.fullName.trim() === "" ? "Enter the full name." : null,
    employeeCode:
      role?.scope === "outlet" && employeeCode === ""
        ? "An outlet role needs an employee code."
        : null,
    email:
      email !== "" && !email.includes("@")
        ? "Enter a valid email."
        : role?.scope === "hq" && email === ""
          ? "An HQ role needs an email."
          : null,
    role: creating && role === null ? "Choose a role." : null,
    outlet:
      role?.scope === "outlet" && draft.outletId === ""
        ? "Choose the outlet for this role."
        : null,
    expiresAt:
      isTechnician(role) && draft.expiresAt === ""
        ? "A technician account needs an expiry date."
        : null,
  };
}

function IdentityFields({
  draft,
  errors,
  onChange,
}: {
  draft: Draft;
  errors: { fullName: string | null; employeeCode: string | null; email: string | null; phone: string | null };
  onChange: (patch: Partial<Draft>) => void;
}) {
  return (
    <>
      <Field label="Full name" error={errors.fullName}>
        {({ id, describedBy, invalid }) => (
          <Input
            placeholder="e.g. Aina binti Ahmad"
            id={id}
            value={draft.fullName}
            autoFocus
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            onChange={(e) => onChange({ fullName: e.target.value })}
          />
        )}
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field
          label="Employee code"
          error={errors.employeeCode}
          hint="For the till. Needed for an outlet role."
        >
          {({ id, describedBy, invalid }) => (
            <Input
              placeholder="e.g. E0123"
              id={id}
              value={draft.employeeCode}
              autoComplete="off"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              onChange={(e) => onChange({ employeeCode: e.target.value })}
            />
          )}
        </Field>
        <Field label="Phone" error={errors.phone}>
          {({ id, describedBy, invalid }) => (
            <Input
              placeholder="e.g. +60 12 345 6789"
              id={id}
              type="tel"
              value={draft.phone}
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              onChange={(e) => onChange({ phone: e.target.value })}
            />
          )}
        </Field>
      </div>
      <Field
        label="Email"
        error={errors.email}
        hint="For the HQ console. Needed for an HQ role."
      >
        {({ id, describedBy, invalid }) => (
          <Input
            placeholder="name@company.com"
            id={id}
            type="email"
            value={draft.email}
            autoComplete="off"
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            onChange={(e) => onChange({ email: e.target.value })}
          />
        )}
      </Field>
    </>
  );
}

const NONE = "none";

function RolePicker({
  roles,
  outlets,
  roleId,
  outletId,
  roleError,
  outletError,
  onChange,
}: {
  roles: Role[];
  outlets: Outlet[];
  roleId: string;
  outletId: string;
  roleError: string | null;
  outletError: string | null;
  onChange: (patch: { roleId?: string; outletId?: string }) => void;
}) {
  const role = roles.find((r) => r.id === roleId) ?? null;
  const roleOptions = [
    { value: NONE, label: "Choose a role" },
    ...roles.map((r) => ({
      value: r.id,
      label: `${r.name} (${r.scope === "hq" ? "HQ" : "outlet"})`,
    })),
  ];
  const outletOptions = [
    { value: NONE, label: "Choose an outlet" },
    ...outlets
      .filter((o) => !o.archived)
      .map((o) => ({ value: o.id, label: o.name })),
  ];

  return (
    <div className="grid grid-cols-2 gap-4">
      <Field label="Role" error={roleError}>
        {({ id, describedBy, invalid }) => (
          <Select
            id={id}
            describedBy={describedBy}
            value={roleId === "" ? NONE : roleId}
            invalid={invalid}
            options={roleOptions}
            onChange={(next) =>
              onChange({ roleId: next === NONE ? "" : next, outletId: "" })
            }
          />
        )}
      </Field>
      {role?.scope === "outlet" && (
        <Field label="Outlet" error={outletError}>
          {({ id, describedBy, invalid }) => (
            <Select
              id={id}
              describedBy={describedBy}
              value={outletId === "" ? NONE : outletId}
              invalid={invalid}
              options={outletOptions}
              onChange={(next) =>
                onChange({ outletId: next === NONE ? "" : next })
              }
            />
          )}
        </Field>
      )}
    </div>
  );
}

function DetailsDialog({
  member,
  roles,
  outlets,
  onClose,
}: {
  member: Staff | null;
  roles: Role[];
  outlets: Outlet[];
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(() => toDraft(member));
  const [submitted, setSubmitted] = useState(false);
  const [savePending, runSave] = usePending();
  const role = roles.find((r) => r.id === draft.roleId) ?? null;
  const errors = validate(draft, member === null, role);
  const errorFor = (value: string | null) => (submitted ? value : null);
  const update = (patch: Partial<Draft>) =>
    setDraft((prev) => ({ ...prev, ...patch }));

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[520px]">
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(true);
            if (Object.values(errors).some((e) => e !== null)) return;
            const name = draft.fullName.trim();
            runSave(() => {
              toast.success(
                member === null ? `${name} added` : `${name} saved`,
              );
              onClose();
            });
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {member === null ? "New staff member" : "Edit staff member"}
            </DialogTitle>
            <DialogDescription>
              {member === null
                ? "An HQ role sends an invite to the email. An outlet role signs in at the till with the employee code and a PIN."
                : "Roles are changed from the row menu."}
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="gap-4">
            <IdentityFields
              draft={draft}
              errors={{
                fullName: errorFor(errors.fullName),
                employeeCode: errorFor(errors.employeeCode),
                email: errorFor(errors.email),
                phone: null,
              }}
              onChange={update}
            />
            {member === null && (
              <RolePicker
                roles={roles}
                outlets={outlets}
                roleId={draft.roleId}
                outletId={draft.outletId}
                roleError={errorFor(errors.role)}
                outletError={errorFor(errors.outlet)}
                onChange={update}
              />
            )}
            {(isTechnician(role) || member?.expiresAt != null) && (
              <Field
                label="Access expires"
                hint="A technician account stops working at the end of this day."
                error={errorFor(errors.expiresAt)}
              >
                {({ id, describedBy, invalid }) => (
                  <DatePicker
                    id={id}
                    className="w-48"
                    value={draft.expiresAt}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    onChange={(next) => update({ expiresAt: next })}
                  />
                )}
              </Field>
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="plain" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={savePending}>
              {savePending
                ? "Saving…"
                : member === null
                  ? "Create"
                  : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AccessDialog({
  member,
  roles,
  outlets,
  onClose,
}: {
  member: Staff;
  roles: Role[];
  outlets: Outlet[];
  onClose: () => void;
}) {
  const [assignments, setAssignments] = useState(member.roles);
  const [draft, setDraft] = useState({ roleId: "", outletId: "" });
  const [submitted, setSubmitted] = useState(false);
  const [addPending, runAdd] = usePending();
  const role = roles.find((r) => r.id === draft.roleId) ?? null;
  const roleError = submitted && role === null ? "Choose a role." : null;
  const outletError =
    submitted && role?.scope === "outlet" && draft.outletId === ""
      ? "Choose the outlet for this role."
      : null;

  function add(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (role === null) return;
    if (role.scope === "outlet" && draft.outletId === "") return;
    const assignment = {
      assignmentId: `new-${assignments.length + 1}`,
      roleId: role.id,
      outletId: role.scope === "outlet" ? draft.outletId : null,
    };
    runAdd(() => {
      setAssignments((prev) => [...prev, assignment]);
      setDraft({ roleId: "", outletId: "" });
      setSubmitted(false);
      toast.success(`${roleLabel(assignment, roles, outlets)} added`);
    });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[520px]">
        <DialogHeader>
          <DialogTitle>Roles of {member.fullName}</DialogTitle>
          <DialogDescription>
            Each change is saved at once and written to the audit log.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="gap-4">
          {assignments.length === 0 ? (
            <p className="text-sm text-ink-secondary">
              No roles. This person cannot sign in anywhere.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {assignments.map((assignment) => {
                const label = roleLabel(assignment, roles, outlets);
                return (
                  <li
                    key={assignment.assignmentId}
                    className="flex items-center justify-between gap-3 rounded-xl border border-line-hair px-3 py-2"
                  >
                    <span className="text-sm text-ink-strong">{label}</span>
                    <Button
                      variant="plain"
                      size="compact"
                      aria-label={`Revoke ${label}`}
                      onClick={() => {
                        setAssignments((prev) =>
                          prev.filter(
                            (a) => a.assignmentId !== assignment.assignmentId,
                          ),
                        );
                        toast.success(`${label} revoked`);
                      }}
                    >
                      Revoke
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
          <form
            onSubmit={add}
            noValidate
            className="flex flex-col gap-3 border-t border-line-hair pt-4"
          >
            <RolePicker
              roles={roles}
              outlets={outlets}
              roleId={draft.roleId}
              outletId={draft.outletId}
              roleError={roleError}
              outletError={outletError}
              onChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
            />
            <Button
              type="submit"
              variant="outline"
              disabled={addPending}
              className="self-start"
            >
              {addPending ? "Adding…" : "Add role"}
            </Button>
          </form>
        </DialogBody>
        <DialogFooter>
          <Button variant="plain" onClick={onClose}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ActionDialog({
  action,
  member,
  onClose,
}: {
  action: ActionKind;
  member: Staff;
  onClose: () => void;
}) {
  const copy = actionCopy(action, member.fullName);
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [actPending, runAction] = usePending();
  const needsReason = action === "suspend";
  const error =
    needsReason && submitted && reason.trim() === ""
      ? "Enter the reason. It goes to the audit log."
      : null;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(true);
            if (needsReason && reason.trim() === "") return;
            runAction(() => {
              toast.success(`${copy.confirm}: ${member.fullName}`);
              onClose();
            });
          }}
        >
          <DialogHeader>
            <DialogTitle>{copy.title}</DialogTitle>
            <DialogDescription>{copy.description}</DialogDescription>
          </DialogHeader>
          <DialogBody className="gap-3">
            {needsReason && (
              <Field label="Reason" error={error}>
                {({ id, describedBy, invalid }) => (
                  <Textarea
                    id={id}
                    rows={2}
                    value={reason}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    onChange={(e) => setReason(e.target.value)}
                  />
                )}
              </Field>
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="plain" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant={copy.destructive ? "destructive" : "primary"}
              disabled={actPending}
            >
              {actPending ? copy.pending : copy.confirm}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const INITIAL = {
  outletId: null as string | null,
  roleId: null as string | null,
  status: null as string | null,
  search: "",
  page: 1,
};

function StaffTab({
  dialog,
  onDialog,
}: {
  dialog: DialogState | null;
  onDialog: (dialog: DialogState | null) => void;
}) {
  const [filters, setFilters] = useState(INITIAL);
  const search = useDeferredValue(filters.search);
  const query = useStaff({ ...filters, search });
  const rolesQuery = useRoles();
  const outletsQuery = useOutlets();
  const me = useMe();
  const canPins = me.data?.permissions.includes("manage_users") ?? false;

  const roles = rolesQuery.data ?? [];
  const outlets = outletsQuery.data ?? [];
  const filtered =
    filters.outletId !== null ||
    filters.roleId !== null ||
    filters.status !== null ||
    filters.search.trim() !== "";

  const patch = (next: Partial<typeof INITIAL>) =>
    setFilters((prev) => ({ ...prev, ...next, page: 1 }));

  return (
    <>
      <FilterBar>
        <SearchInput
          value={filters.search}
          onChange={(next) => patch({ search: next })}
          placeholder="Search name, code or email"
        />
        <Select
          label="Outlet"
          className="w-48"
          value={filters.outletId ?? ALL}
          onChange={(next) => patch({ outletId: next === ALL ? null : next })}
          options={[
            { value: ALL, label: "All outlets" },
            ...outlets.map((o) => ({ value: o.id, label: o.name })),
          ]}
        />
        <Select
          label="Role"
          className="w-48"
          value={filters.roleId ?? ALL}
          onChange={(next) => patch({ roleId: next === ALL ? null : next })}
          options={[
            { value: ALL, label: "All roles" },
            ...roles.map((r) => ({ value: r.id, label: r.name })),
          ]}
        />
        <Select
          label="Status"
          className="w-40"
          value={filters.status ?? ALL}
          onChange={(next) => patch({ status: next === ALL ? null : next })}
          options={[
            { value: ALL, label: "All statuses" },
            { value: "active", label: "Active" },
            { value: "suspended", label: "Suspended" },
          ]}
        />
      </FilterBar>
      {query.isPending ? (
        <LoadingRows label="Loading staff…" />
      ) : query.isError ? (
        <ErrorState
          title="Could not load staff."
          onRetry={() => void query.refetch()}
        />
      ) : query.data.rows.length === 0 && filters.page > 1 ? (
        <EmptyState
          title="No staff on this page"
          description="The rows that were here no longer match."
          action={
            <Button
              variant="plain"
              size="compact"
              onClick={() => setFilters((prev) => ({ ...prev, page: 1 }))}
            >
              Go to the first page
            </Button>
          }
        />
      ) : query.data.rows.length === 0 ? (
        <EmptyState
          title="No staff found"
          description={
            filtered
              ? "Try another search, outlet, role or status."
              : "Add the first staff member with “New staff”."
          }
        />
      ) : (
        <div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Roles</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>PIN</TableHead>
                <TableHead>Employee code</TableHead>
                <TableHead align="right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.data.rows.map((member) => (
                <TableRow
                  key={member.id}
                  className={
                    member.status === "suspended" ? "text-ink-muted" : undefined
                  }
                >
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium text-ink-strong">
                        {member.fullName}
                      </span>
                      <span className="text-xs text-ink-muted">
                        {member.email ?? member.phone ?? "No email"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {member.roles.length === 0 ? (
                      <span className="text-ink-muted">No roles</span>
                    ) : (
                      <ul className="flex flex-col gap-0.5">
                        {member.roles.map((assignment) => (
                          <li key={assignment.assignmentId}>
                            {roleLabel(assignment, roles, outlets)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col items-start gap-1">
                      <StatusCell status={member.status} />
                      {member.expiresAt !== null && (
                        <span className="text-xs text-ink-muted">
                          Expires {formatDate(member.expiresAt)}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <PinCell state={member.pinState} />
                  </TableCell>
                  <TableCell mono emphasis="quiet">{member.employeeCode ?? "—"}</TableCell>
                  <TableCell align="right">
                    <RowActions
                      member={member}
                      own={me.data?.id === member.id}
                      canPins={canPins}
                      onOpen={onDialog}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <TablePagination
            rowCount={query.data.total}
            noun={["person", "people"]}
            pageIndex={filters.page - 1}
            pageCount={query.data.pageCount}
            canPrevious={filters.page > 1}
            canNext={filters.page < query.data.pageCount}
            onPrevious={() =>
              setFilters((prev) => ({ ...prev, page: prev.page - 1 }))
            }
            onNext={() =>
              setFilters((prev) => ({ ...prev, page: prev.page + 1 }))
            }
          />
        </div>
      )}
      {dialog?.kind === "create" && (
        <DetailsDialog
          member={null}
          roles={roles}
          outlets={outlets}
          onClose={() => onDialog(null)}
        />
      )}
      {dialog?.kind === "edit" && (
        <DetailsDialog
          member={dialog.member}
          roles={roles}
          outlets={outlets}
          onClose={() => onDialog(null)}
        />
      )}
      {dialog?.kind === "access" && (
        <AccessDialog
          member={dialog.member}
          roles={roles}
          outlets={outlets}
          onClose={() => onDialog(null)}
        />
      )}
      {dialog?.kind === "action" && (
        <ActionDialog
          action={dialog.action}
          member={dialog.member}
          onClose={() => onDialog(null)}
        />
      )}
    </>
  );
}

function titleCase(value: string) {
  const text = value.replaceAll("_", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function RolesTab() {
  const query = useRoles();
  if (query.isPending) return <LoadingRows label="Loading roles…" />;
  if (query.isError)
    return (
      <ErrorState
        title="Could not load roles."
        onRetry={() => void query.refetch()}
      />
    );

  const permissions = [...new Set(query.data.flatMap((r) => r.permissions))];

  return (
    <Panel
      title="Roles and permissions"
      description="Read-only. The server enforces these checks. An outlet role applies only at the outlet it is granted for."
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Permission</TableHead>
            {query.data.map((role) => (
              <TableHead key={role.id} align="center">
                <span className="flex flex-col">
                  {role.name}
                  <span className="text-xs font-normal text-ink-muted">
                    {role.scope === "hq" ? "HQ" : "Outlet"}
                  </span>
                </span>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {permissions.map((permission) => (
            <TableRow key={permission}>
              <TableCell>{titleCase(permission)}</TableCell>
              {query.data.map((role) => (
                <TableCell key={role.id} align="center">
                  {role.permissions.includes(permission) ? (
                    <CheckIcon
                      size={18}
                      className="inline text-success-text"
                      aria-label="Allowed"
                    />
                  ) : (
                    <XIcon
                      size={16}
                      className="inline text-ink-disabled"
                      aria-label="Not allowed"
                    />
                  )}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Panel>
  );
}

function StaffScreen() {
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [tab, setTab] = useState("staff");

  return (
    <section>
      <PageHeader
        title="Staff & roles"
        actions={
          <Button
            onClick={() => {
              setTab("staff");
              setDialog({ kind: "create" });
            }}
          >
            New staff
          </Button>
        }
      />
      <Tabs
        value={tab}
        onValueChange={(next) => setTab(String(next))}
        variant="underline"
      >
        <TabsList>
          <TabsTab value="staff">Staff</TabsTab>
          <TabsTab value="roles">Roles &amp; permissions</TabsTab>
        </TabsList>
        <TabsPanel value="staff">
          <StaffTab dialog={dialog} onDialog={setDialog} />
        </TabsPanel>
        <TabsPanel value="roles">
          <RolesTab />
        </TabsPanel>
      </Tabs>
    </section>
  );
}

export default function StaffRoute() {
  return (
    <PermissionGate permission="manage_users">
      <StaffScreen />
    </PermissionGate>
  );
}
