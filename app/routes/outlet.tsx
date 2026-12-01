import {
  PlusIcon,
} from "lucide-react";
import { useState } from "react";
import type { Route } from "./+types/outlet";

import { ConfirmDialog } from "~/components/confirm-dialog";
import {
  SetupBlock,
  SetupField,
  SetupPage,
  SetupRow,
  SetupSection,
  SetupSegmented,
  StatusDot,
} from "~/components/setup";
import {
  EmptyState,
  ErrorState,
  LoadingRows,
  PageHeader,
} from "~/components/states";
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
import { Input, InputGroup, InputSuffix } from "~/components/ui/input";
import { Tabs, TabsList, TabsPanel, TabsTab } from "~/components/ui/tabs";
import { Textarea } from "~/components/ui/textarea";
import { toast } from "~/components/ui/toast";
import { formatDateTime, parseDecimal } from "~/lib/format";
import { usePending } from "~/lib/pending";
import { useMe, useOutlet, useTills } from "~/mock/queries";
import type { Outlet, Till } from "~/mock/types";

export const meta: Route.MetaFunction = () => [
  { title: "Outlet · PRB HQ Admin" },
];

/** The API keeps rates as fractions; the form shows percent. */
function toPercent(rate: string) {
  return String(Math.round((parseDecimal(rate) ?? 0) * 1e6) / 1e4);
}

function tidyAddress(value: string) {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "")
    .join("\n");
}

type Draft = {
  name: string;
  timezone: string;
  sstNo: string;
  address: string;
  sst: string;
  service: string;
  closeAfter: string;
};

function toDraft(outlet: Outlet): Draft {
  return {
    name: outlet.name,
    timezone: outlet.timezone,
    sstNo: outlet.sstRegistrationNo ?? "",
    address: outlet.address,
    sst: toPercent(outlet.sstRate),
    service: toPercent(outlet.serviceChargeRate),
    closeAfter: outlet.paidTableCloseHours,
  };
}

function hoursError(value: string) {
  const n = parseDecimal(value);
  return n === null || n < 0.5 || n > 24
    ? "Enter hours from 0.5 to 24."
    : null;
}

function percentError(value: string) {
  const n = parseDecimal(value);
  return n === null || n < 0 || n > 100
    ? "Enter a percent from 0 to 100."
    : null;
}

function timezoneError(value: string) {
  if (value.trim() === "") return "Enter the timezone.";
  try {
    new Intl.DateTimeFormat("en", { timeZone: value.trim() });
    return null;
  } catch {
    return "Enter an IANA timezone, for example Asia/Kuala_Lumpur.";
  }
}

function SettingsTab({ outlet }: { outlet: Outlet }) {
  const me = useMe();
  const canEdit =
    (me.data?.permissions.includes("manage_outlets") ?? false) &&
    !outlet.archived;
  const [draft, setDraft] = useState(() => toDraft(outlet));
  const [submitted, setSubmitted] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pending, run] = usePending();

  const errors = {
    name: draft.name.trim() === "" ? "Enter the outlet name." : null,
    timezone: timezoneError(draft.timezone),
    address:
      tidyAddress(draft.address).length > 300
        ? "Use at most 300 characters."
        : null,
    sst: percentError(draft.sst),
    service: percentError(draft.service),
    closeAfter: hoursError(draft.closeAfter),
  };
  const errorFor = (key: keyof typeof errors) =>
    submitted ? errors[key] : null;

  const original = toDraft(outlet);
  const dirty = (Object.keys(draft) as (keyof Draft)[]).some(
    (key) => draft[key].trim() !== original[key].trim(),
  );

  const update = (patch: Partial<Draft>) => {
    setSaved(false);
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  return (
    <SetupPage>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
          if (Object.values(errors).some((e) => e !== null)) return;
          run(() => {
            setSaved(true);
            toast.success("Outlet saved");
          });
        }}
      >
        {!canEdit && (
          <p className="mb-5 text-sm text-ink-secondary">
            Read-only. You need the “manage outlets” permission to change these.
          </p>
        )}
        <SetupSection title="Outlet">
          <SetupBlock>
            <SetupField label="Name" error={errorFor("name")}>
              {({ id, describedBy, invalid }) => (
                <Input
                  placeholder="e.g. PRB Pilot 123"
                  id={id}
                  value={draft.name}
                  disabled={!canEdit}
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  onChange={(e) => update({ name: e.target.value })}
                />
              )}
            </SetupField>
            <SetupField
              label="Timezone"
              hint="IANA name, for example Asia/Kuala_Lumpur."
              error={errorFor("timezone")}
            >
              {({ id, describedBy, invalid }) => (
                <Input
                  placeholder="e.g. Asia/Kuala_Lumpur"
                  id={id}
                  value={draft.timezone}
                  disabled={!canEdit}
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  onChange={(e) => update({ timezone: e.target.value })}
                />
              )}
            </SetupField>
            <SetupField
              label="Address"
              hint="Printed at the top of the receipt. Leave empty to print none."
              error={errorFor("address")}
            >
              {({ id, describedBy, invalid }) => (
                <Textarea
                  id={id}
                  rows={3}
                  value={draft.address}
                  disabled={!canEdit}
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  onChange={(e) => update({ address: e.target.value })}
                />
              )}
            </SetupField>
          </SetupBlock>
        </SetupSection>

        <SetupSection title="Tax and service charge">
          <SetupBlock>
            <SetupField
              label="SST registration number"
              hint="Leave empty when the outlet is not SST registered."
            >
              {({ id, describedBy }) => (
                <Input
                  id={id}
                  // Format of a Royal Malaysian Customs SST number; to be
                  // confirmed with PRB before release.
                  placeholder="e.g. W10-1808-31000000"
                  value={draft.sstNo}
                  disabled={!canEdit}
                  aria-describedby={describedBy}
                  onChange={(e) => update({ sstNo: e.target.value })}
                />
              )}
            </SetupField>
            <SetupField
              label="SST"
              hint="Sales and Service Tax"
              error={errorFor("sst")}
            >
              {({ id, describedBy, invalid }) => (
                <InputGroup>
                  <Input
                    placeholder="e.g. 6"
                    id={id}
                    inputMode="decimal"
                    value={draft.sst}
                    disabled={!canEdit}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    onChange={(e) => update({ sst: e.target.value })}
                  />
                  <InputSuffix>%</InputSuffix>
                </InputGroup>
              )}
            </SetupField>
            <SetupField
              label="Service charge"
              hint="Dine-in orders only."
              error={errorFor("service")}
            >
              {({ id, describedBy, invalid }) => (
                <InputGroup>
                  <Input
                    placeholder="e.g. 10"
                    id={id}
                    inputMode="decimal"
                    value={draft.service}
                    disabled={!canEdit}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    onChange={(e) => update({ service: e.target.value })}
                  />
                  <InputSuffix>%</InputSuffix>
                </InputGroup>
              )}
            </SetupField>
          </SetupBlock>
        </SetupSection>

        <SetupSection title="Tables">
          <SetupBlock>
            <SetupField
              label="Close a paid table after"
              hint="A fully paid table with no new round closes by itself. A table with unpaid lines never does."
              error={errorFor("closeAfter")}
            >
              {({ id, describedBy, invalid }) => (
                <InputGroup>
                  <Input
                    placeholder="e.g. 2"
                    id={id}
                    inputMode="decimal"
                    className="pr-16"
                    value={draft.closeAfter}
                    disabled={!canEdit}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    onChange={(e) => update({ closeAfter: e.target.value })}
                  />
                  <InputSuffix>hours</InputSuffix>
                </InputGroup>
              )}
            </SetupField>
          </SetupBlock>
        </SetupSection>

        {canEdit && (
          // Pinned to the foot of the scroll area, so Save is in view from
          // the first field to the last. The negative offsets reach past
          // <main>'s bottom padding, so nothing scrolls by underneath.
          <div className="sticky -bottom-5 z-10 -mb-5 mt-6 flex items-center justify-end gap-3 border-t border-line-hair bg-background py-3 md:-bottom-6 md:-mb-6">
            <p role="status" className="mr-auto text-sm">
              {dirty ? (
                <span className="text-ink-secondary">Unsaved changes</span>
              ) : saved ? (
                <span className="text-success-text">Saved.</span>
              ) : null}
            </p>
            <Button
              type="button"
              variant="plain"
              disabled={!dirty}
              onClick={() => setDraft(toDraft(outlet))}
            >
              Reset
            </Button>
            <Button type="submit" disabled={!dirty || pending}>
              {pending ? "Saving…" : "Save changes"}
            </Button>
          </div>
        )}
      </form>
    </SetupPage>
  );
}

function TillState({ till }: { till: Till }) {
  if (till.state === "archived")
    return <StatusBadge tone="neutral">Archived</StatusBadge>;
  if (till.state === "paired")
    return <StatusBadge tone="success">Paired</StatusBadge>;
  return <StatusBadge tone="warning">Not paired</StatusBadge>;
}

function PairingDialog({
  till,
  onClose,
}: {
  till: Till;
  onClose: () => void;
}) {
  const [pairing, setPairing] = useState<
    { code: string; expiresAt: string | null } | null
  >(null);
  const [pending, run] = usePending();
  const code = pairing?.code ?? null;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Pairing code for {till.name}</DialogTitle>
          <DialogDescription>
            {till.state === "paired"
              ? "A tablet is paired with this till. When the new code is used, that tablet stops working and must be paired again."
              : "Enter the code on the tablet to pair it with this till."}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="gap-3">
          {code === null ? (
            <p className="text-sm text-ink-secondary">
              The code is shown once. A new code replaces any earlier unused
              code.
            </p>
          ) : (
            <div className="flex flex-col items-center gap-1 rounded-xl border border-line-hair bg-fill-hover px-4 py-5">
              <output
                aria-label="Pairing code"
                className="font-mono text-3xl font-semibold tracking-[0.3em] text-ink-heading"
              >
                {code}
              </output>
              <p className="text-sm text-ink-secondary">
                {pairing?.expiresAt === null || pairing === null
                  ? "Use it soon: the code expires."
                  : `Expires ${formatDateTime(pairing.expiresAt)}. It works once.`}
              </p>
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="plain" onClick={onClose}>
            {code === null ? "Cancel" : "Done"}
          </Button>
          {code === null && (
            <Button
              disabled={pending}
              onClick={() =>
                run(() =>
                  setPairing({
                    code: String(Math.floor(100000 + Math.random() * 900000)),
                    // The server hands out a code that lives for ten minutes.
                    expiresAt: new Date(
                      Date.now() + 10 * 60_000,
                    ).toISOString(),
                  }),
                )
              }
            >
              {pending ? "Creating…" : "Create code"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ArchiveTillDialog({
  till,
  onClose,
}: {
  till: Till;
  onClose: () => void;
}) {
  const [pending, run] = usePending();
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Archive {till.name}?</DialogTitle>
          <DialogDescription>
            {till.state === "paired"
              ? "The paired tablet stops working at once. "
              : ""}
            An archived till cannot be paired or used again, and this cannot be
            undone here.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="plain" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() =>
              run(() => {
                toast.success(`${till.name} archived`);
                onClose();
              })
            }
          >
            {pending ? "Archiving…" : "Archive till"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** PRD 7.10: the hub reports every 10s and counts as gone after 30s. */
function hubOnline(lastReportAt: string | null) {
  if (lastReportAt === null) return false;
  return Date.now() - Date.parse(lastReportAt) < 30_000;
}

function EnrolmentDialog({
  outlet,
  onClose,
}: {
  outlet: Outlet;
  onClose: () => void;
}) {
  const [issued, setIssued] = useState<
    { code: string; expiresAt: string } | null
  >(null);
  const [pending, run] = usePending();

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Enrolment code for {outlet.name}</DialogTitle>
          <DialogDescription>
            {outlet.hubEnrolledAt === null
              ? "A technician enters this code on the hub to bind it to this outlet. Enrolment needs internet once."
              : "This outlet already has a hub. A new code replaces the one it holds, and the hub must be enrolled again."}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="gap-3">
          {issued === null ? (
            <p className="text-sm text-ink-secondary">
              The code is shown once. A new code replaces any earlier unused
              code.
            </p>
          ) : (
            <div className="flex flex-col items-center gap-1 rounded-xl border border-line-hair bg-fill-hover px-4 py-5">
              <output
                aria-label="Enrolment code"
                className="font-mono text-3xl font-semibold tracking-[0.3em] text-ink-heading"
              >
                {issued.code}
              </output>
              <p className="text-sm text-ink-secondary">
                Expires {formatDateTime(issued.expiresAt)}. It works once.
              </p>
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="plain" onClick={onClose}>
            {issued === null ? "Cancel" : "Done"}
          </Button>
          {issued === null && (
            <Button
              disabled={pending}
              onClick={() =>
                run(() =>
                  setIssued({
                    code: String(
                      Math.floor(10000000 + Math.random() * 89999999),
                    ).replace(/(\d{4})(\d{4})/, "$1-$2"),
                    expiresAt: new Date(
                      Date.now() + 24 * 60 * 60_000,
                    ).toISOString(),
                  }),
                )
              }
            >
              {pending ? "Creating…" : "Create code"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function HubTab({ outlet }: { outlet: Outlet }) {
  const me = useMe();
  const canEdit =
    (me.data?.permissions.includes("manage_outlets") ?? false) &&
    !outlet.archived;
  const [authority, setAuthority] = useState(outlet.writeAuthority);
  const [confirming, setConfirming] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const enrolled = outlet.hubEnrolledAt !== null;
  const online = hubOnline(outlet.hubLastReportAt);

  return (
    <SetupPage>
      {/* The hub first: it has to be there before the outlet can write at it. */}
      <SetupSection title="Hub" note="One per outlet. It keeps the outlet selling when the internet drops.">
        <SetupBlock>
          <SetupRow label="Status">
            {!enrolled ? (
              <StatusDot tone="muted">Not enrolled</StatusDot>
            ) : (
              <StatusDot tone={online ? "success" : "error"}>
                {online ? "Connected" : "Disconnected"}
                {outlet.hubLastReportAt !== null && (
                  <span className="text-ink-muted">
                    {" "}
                    · last report {formatDateTime(outlet.hubLastReportAt)}
                  </span>
                )}
              </StatusDot>
            )}
          </SetupRow>
          {enrolled && outlet.hubEnrolledAt !== null && (
            <SetupRow label="Enrolled">
              {formatDateTime(outlet.hubEnrolledAt)}
            </SetupRow>
          )}
          {canEdit && (
            <SetupRow
              label="Enrolment code"
              hint="A technician enters it on the hub. It works once."
            >
              <Button variant="plain" onClick={() => setEnrolling(true)}>
                {enrolled ? "Issue a new code" : "Issue code"}
              </Button>
            </SetupRow>
          )}
        </SetupBlock>
      </SetupSection>

      <SetupSection title="Write authority">
        <SetupBlock>
          <SetupRow
            label="Writes at"
            hint={
              authority === "hub"
                ? "Writes at the outlet, then sends up to HQ."
                : "Writes straight to HQ. Needs internet to sell."
            }
          >
            <SetupSegmented
              label="Writes at"
              value={authority}
              options={[
                { value: "hub", label: "Hub" },
                { value: "cloud", label: "Cloud" },
              ]}
              disabled={!canEdit}
              onChange={() => setConfirming(true)}
            />
          </SetupRow>
        </SetupBlock>
      </SetupSection>

      {confirming && (
        <ConfirmDialog
          title={`Switch ${outlet.name} to ${authority === "hub" ? "cloud" : "hub"}?`}
          description={
            authority === "hub"
              ? "The outlet writes straight to the main server from now on. If its internet drops, selling stops."
              : "The hub takes over. The main server stops accepting direct writes from this outlet's devices."
          }
          confirmLabel="Switch"
          onConfirm={() => {
            const next = authority === "hub" ? "cloud" : "hub";
            setAuthority(next);
            setConfirming(false);
            toast.success(`${outlet.name} now writes at the ${next}`);
          }}
          onClose={() => setConfirming(false)}
        />
      )}
      {enrolling && (
        <EnrolmentDialog outlet={outlet} onClose={() => setEnrolling(false)} />
      )}
    </SetupPage>
  );
}

/** The new-till row at the foot of the list — the till's "New station" card. */
function AddTillRow({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [pending, run] = usePending();
  const error =
    submitted && name.trim() === ""
      ? "Enter a name, for example Till 2."
      : null;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
        if (name.trim() === "") return;
        const added = name.trim();
        run(() => {
          toast.success(`${added} added`);
          onClose();
        });
      }}
    >
      <SetupField label="New till name" error={error}>
        {({ id, describedBy, invalid }) => (
          <Input
            id={id}
            value={name}
            autoFocus
            placeholder="e.g. Till 2"
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            onChange={(e) => setName(e.target.value)}
          />
        )}
      </SetupField>
      <div className="flex justify-end gap-2 pb-3">
        <Button type="button" variant="plain" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add till"}
        </Button>
      </div>
    </form>
  );
}

type TillDialog =
  | { kind: "pair"; till: Till }
  | { kind: "archive"; till: Till };

function TillsTab({ outletId }: { outletId: string }) {
  const query = useTills(outletId);
  const me = useMe();
  const canEdit = me.data?.permissions.includes("manage_outlets") ?? false;
  const [dialog, setDialog] = useState<TillDialog | null>(null);
  const [adding, setAdding] = useState(false);
  const tills = query.data ?? [];

  return (
    <SetupPage>
      <SetupSection
        title="Tills"
        note="Each till is one tablet at the counter. Pair a tablet with a one-time code."
        action={
          canEdit &&
          !adding &&
          query.isSuccess && (
            <Button
              variant="plain"
              className="gap-1.5"
              onClick={() => setAdding(true)}
            >
              <PlusIcon size={16} strokeWidth={2.4} aria-hidden="true" />
              Add till
            </Button>
          )
        }
      >
        {query.isPending ? (
          <LoadingRows label="Loading tills…" rows={2} />
        ) : query.isError ? (
          <ErrorState
            title="Could not load tills."
            onRetry={() => void query.refetch()}
          />
        ) : tills.length === 0 && !adding ? (
          <EmptyState
            title="No tills yet"
            description={
              canEdit ? "Add the first till." : "An HQ admin can add tills."
            }
          />
        ) : (
          <SetupBlock>
            {tills.map((till) => (
              <div
                key={till.id}
                className="flex min-h-14 flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={
                        till.state === "archived"
                          ? "text-sm font-medium text-ink-muted"
                          : "text-sm font-medium text-ink-strong"
                      }
                    >
                      {till.name}
                    </span>
                    <TillState till={till} />
                  </div>
                  {till.pairedAt !== null && (
                    <p className="mt-0.5 text-sm text-ink-secondary">
                      Paired {formatDateTime(till.pairedAt)}
                    </p>
                  )}
                </div>
                {canEdit && till.state !== "archived" && (
                  <span className="inline-flex flex-none gap-2">
                    <Button
                      variant="plain"
                      size="compact"
                      aria-label={`Pairing code for ${till.name}`}
                      onClick={() => setDialog({ kind: "pair", till })}
                    >
                      Pairing code
                    </Button>
                    <Button
                      variant="plain"
                      size="compact"
                      aria-label={`Archive ${till.name}`}
                      onClick={() => setDialog({ kind: "archive", till })}
                    >
                      Archive
                    </Button>
                  </span>
                )}
              </div>
            ))}
            {adding && <AddTillRow onClose={() => setAdding(false)} />}
          </SetupBlock>
        )}
      </SetupSection>
      {dialog?.kind === "pair" && (
        <PairingDialog till={dialog.till} onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === "archive" && (
        <ArchiveTillDialog till={dialog.till} onClose={() => setDialog(null)} />
      )}
    </SetupPage>
  );
}

function OutletScreen({ outletId }: { outletId: string }) {
  const query = useOutlet(outletId);

  if (query.isPending) return <LoadingRows label="Loading outlet…" />;
  if (query.isError)
    return (
      <ErrorState
        title="Could not load this outlet."
        onRetry={() => void query.refetch()}
      />
    );
  if (query.data === null)
    return (
      <EmptyState
        title="Outlet not found"
        description="Go back to Outlets and pick one from the list."
      />
    );

  const outlet = query.data;

  return (
    <section>
      <PageHeader
        parent={{ to: "/outlets", label: "Outlets" }}
        title={outlet.name}
        actions={
          // No link to the floor plan: it is its own sidebar entry, right
          // under Outlets, and opens on the pilot outlet.
          outlet.archived ? (
            <StatusBadge tone="neutral">Archived</StatusBadge>
          ) : null
        }
      />
      {/* As the till's Outlet setup, each tab's column is centred under the bar. */}
      <Tabs defaultValue="settings" variant="underline" className="gap-6">
        <TabsList>
          <TabsTab value="settings">Settings</TabsTab>
          <TabsTab value="tills">Tills</TabsTab>
          <TabsTab value="hub">Hub</TabsTab>
        </TabsList>
        <TabsPanel value="settings">
          <SettingsTab outlet={outlet} />
        </TabsPanel>
        <TabsPanel value="hub">
          <HubTab outlet={outlet} />
        </TabsPanel>
        <TabsPanel value="tills">
          <TillsTab outletId={outlet.id} />
        </TabsPanel>
      </Tabs>
    </section>
  );
}

export default function OutletRoute({ params }: Route.ComponentProps) {
  return <OutletScreen key={params.outletId} outletId={params.outletId} />;
}
