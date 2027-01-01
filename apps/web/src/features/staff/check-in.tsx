// Checks a child in (plan C2, visits.md 1-2): the branch where the visit happens (the child's own by default)
// the visit type and the reason (visits.md 10). The visit then shows in the doctor's queue and at the desk. The
// doctor and the receptionist both do it (DR-71); a child already checked in today gets a note instead of the form.
import { can, VISIT_REASONS, type ChildProfile, type Role } from "@pedo/shared";
import { useState } from "react";
import { Button, ButtonLink } from "../../design/button.tsx";
import { Card } from "../../design/card.tsx";
import { Field, SelectField } from "../../design/field.tsx";
import { errorCodeOf } from "../../hooks/errors.ts";
import { useCheckIn, useDesk } from "../../hooks/use-reception.ts";
import { useLang } from "../../i18n/i18n.ts";
import { staffHref } from "./routes.ts";

type Reason = (typeof VISIT_REASONS)[number];

/** One tap per reason; Other opens a short text box. */
function ReasonPicker({ value, onChange }: { value: Reason | null; onChange: (r: Reason) => void }) {
  const { t } = useLang();
  return (
    <fieldset className="grid gap-2 sm:col-span-3">
      <legend className="mb-1 font-bold">{t("desk.reason")}</legend>
      <div className="flex flex-wrap gap-2">
        {VISIT_REASONS.map((r) => (
          <label
            key={r}
            className={`flex min-h-11 cursor-pointer items-center rounded-control px-4 font-extrabold ${value === r ? "bg-primary text-on-primary" : "bg-surface-sunken"}`}
          >
            <input type="radio" name="reason" className="sr-only" checked={value === r} onChange={() => onChange(r)} />
            {t(`reason.${r}`)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Reason (with a note for Other) and its note box: the part of the form that is new with visits.md 10. */
function ReasonFields({
  reason,
  note,
  onReason,
  onNote,
}: {
  reason: Reason | null;
  note: string;
  onReason: (r: Reason) => void;
  onNote: (n: string) => void;
}) {
  const { t } = useLang();
  return (
    <>
      <ReasonPicker value={reason} onChange={onReason} />
      {reason === "OTHER" ? (
        <div className="sm:col-span-3">
          <Field
            label={t("desk.reasonNote")}
            dir="auto"
            maxLength={100}
            value={note}
            onChange={(e) => onNote(e.target.value)}
          />
        </div>
      ) : null}
    </>
  );
}

function CheckInForm({ child, checkIn }: { child: ChildProfile; checkIn: ReturnType<typeof useCheckIn> }) {
  const { lang, t } = useLang();
  const desk = useDesk();
  const [branchId, setBranchId] = useState(child.branch.id);
  const [typeId, setTypeId] = useState<number | null>(null);
  const [reason, setReason] = useState<Reason | null>(null);
  const [note, setNote] = useState("");
  const types = desk.data?.visitTypes ?? [];
  const visitTypeId = typeId ?? types[0]?.id ?? 0;
  const name = (x: { nameAr: string; nameEn: string }) => (lang === "ar" ? x.nameAr : x.nameEn);
  const already = checkIn.isError && errorCodeOf(checkIn.error) === "CONFLICT";
  const ready = Boolean(visitTypeId && reason && (reason !== "OTHER" || note.trim()));
  const send = () =>
    reason &&
    checkIn.mutate({
      childId: child.id,
      branchId,
      visitTypeId,
      reason,
      reasonNote: reason === "OTHER" ? note.trim() : null,
    });
  return (
    <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
      <ReasonFields reason={reason} note={note} onReason={setReason} onNote={setNote} />
      <SelectField
        label={t("fin.branch")}
        value={String(branchId)}
        onChange={(v) => setBranchId(Number(v))}
        options={(desk.data?.branches ?? []).map((b) => ({ value: String(b.id), label: name(b) }))}
      />
      <SelectField
        label={t("desk.visitType")}
        value={String(visitTypeId)}
        onChange={(v) => setTypeId(Number(v))}
        options={types.map((v) => ({ value: String(v.id), label: name(v) }))}
      />
      <Button pending={checkIn.isPending} disabled={!ready} onClick={send}>
        {t("desk.checkIn")}
      </Button>
      {checkIn.isError ? <p role="alert">{t(already ? "desk.already" : "common.error")}</p> : null}
    </div>
  );
}

/** Where the visit is found after check-in: the doctor opens it, the receptionist goes back to the desk. */
function VisitLink({ visitId, role }: { visitId: number; role: Role }) {
  const { t } = useLang();
  const doctor = can(role, "visit.readClinical");
  return (
    <ButtonLink href={staffHref(doctor ? { name: "visit", id: visitId } : { name: "desk" })} variant="secondary">
      {t(doctor ? "visit.open" : "desk.title")}
    </ButtonLink>
  );
}

export function CheckInCard({ child, role }: { child: ChildProfile; role: Role }) {
  const { t } = useLang();
  const checkIn = useCheckIn();
  const today = useDesk().data?.visits.find((v) => v.child.id === child.id);
  const visitId = checkIn.data?.id ?? today?.id;
  return (
    <Card title={t("desk.checkIn")}>
      {visitId ? (
        <div className="grid gap-2">
          <p role="status" className="font-bold">
            {t(checkIn.isSuccess ? "desk.checkedIn" : "desk.already")}
          </p>
          <VisitLink visitId={visitId} role={role} />
        </div>
      ) : (
        <CheckInForm child={child} checkIn={checkIn} />
      )}
    </Card>
  );
}
