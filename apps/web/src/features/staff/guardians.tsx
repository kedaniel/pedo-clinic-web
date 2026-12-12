// A child's guardians for the receptionist (plan C1, roles.md 3, 5, 6, 8): who is linked and their account state,
// invite or resend, a reset code for a guardian who forgot her password, and closing an account. A code shows
// once, with a WhatsApp button that writes the message on the clinic phone; she presses send.
import type { ChildGuardians, InviteRequest } from "@pedo/shared";
import { useState, type FormEvent, type ReactNode } from "react";
import { Button, ButtonLink } from "../../design/button.tsx";
import { Callout, Card, Pill } from "../../design/card.tsx";
import { Field, SelectField } from "../../design/field.tsx";
import { errorCodeOf } from "../../hooks/errors.ts";
import { useParentPhones } from "../../hooks/use-parent-phones.ts";
import { useGuardianEdit, useGuardians } from "../../hooks/use-reception.ts";
import { useLang } from "../../i18n/i18n.ts";
import { QrCode } from "../../design/qr.tsx";
import { callLink, codeLink, codeMessage, whatsappLink } from "./reception-models.ts";
import { staffHref } from "./routes.ts";
import { keepCardCode } from "./vaccine-card.tsx";

type Guardian = ChildGuardians["guardians"][number];
type Sent = { kind: "invite" | "reset"; phone: string; code: string };

const RELATIONSHIPS = ["MOTHER", "FATHER", "GRANDPARENT", "OTHER"] as const;
const STATUS_TONE = { INVITED: "butter", ACTIVE: "mint", CLOSED: "sunken" } as const;

function CodeBox({ sent, childId }: { sent: Sent; childId: number }) {
  const { t } = useLang();
  const site = window.location.origin;
  const message = codeMessage(sent.kind, sent.code, site);
  return (
    <Callout>
      <div className="flex flex-wrap items-center gap-4">
        <QrCode value={codeLink(sent.kind, sent.code, site)} label={t("guard.qrLabel")} />
        <div className="grid flex-1 gap-2">
          <p className="font-bold">{t(sent.kind === "invite" ? "guard.inviteReady" : "guard.resetReady")}</p>
          <p>{t("guard.scanHint")}</p>
          <ButtonLink href={whatsappLink(sent.phone, message)} target="_blank" rel="noreferrer">
            {t("guard.sendWhatsapp")}
          </ButtonLink>
          {sent.kind === "invite" ? (
            <ButtonLink
              variant="secondary"
              href={staffHref({ name: "vaccine-card", id: childId })}
              onClick={() => keepCardCode(childId, sent.code)}
            >
              {t("card.print")}
            </ButtonLink>
          ) : null}
        </div>
      </div>
    </Callout>
  );
}

/** Closing asks once more in place: it ends her sign-in and reminders at once (roles.md 8). */
function CloseControl({ childId, guardianId }: { childId: number; guardianId: number }) {
  const { t } = useLang();
  const { close } = useGuardianEdit(childId);
  const [closing, setClosing] = useState(false);
  return (
    <>
      {!closing ? (
        <Button variant="quiet" onClick={() => setClosing(true)}>
          {t("guard.close")}
        </Button>
      ) : null}
      {closing ? (
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-bold">{t("guard.closeSure")}</span>
          <Button variant="secondary" pending={close.isPending} onClick={() => close.mutate(guardianId)}>
            {t("guard.closeYes")}
          </Button>
          <Button variant="quiet" onClick={() => setClosing(false)}>
            {t("common.cancel")}
          </Button>
        </span>
      ) : null}
    </>
  );
}

/** The mother's and father's numbers a parent typed in the app (roles.md 9): call, WhatsApp, or invite them. */
function ParentNumbers({ childId, onInvite }: { childId: number; onInvite: (p: InviteRequest) => void }) {
  const { t } = useLang();
  const query = useParentPhones(childId);
  const others = (query.data?.parents ?? []).filter((p) => p.source !== "GUARDIAN");
  if (others.length === 0) return null;
  return (
    <div className="grid gap-2">
      <h3 className="font-extrabold">{t("parents.staffTitle")}</h3>
      <ul className="grid gap-2">
        {others.map((p) => (
          <li key={p.relationship} className="grid gap-2 rounded-card bg-surface-sunken px-4 py-3">
            <span className="grid">
              <span className="font-bold">{t(`guard.rel${p.relationship}`)}</span>
              <span className="text-sm tabular-nums" dir="ltr">
                {p.phone ?? t(p.source === "MISSING" ? "parents.missing" : "parents.notAvailable")}
              </span>
            </span>
            {p.phone ? (
              <Actions>
                <ContactLinks phone={p.phone} />
                <Button
                  variant="secondary"
                  onClick={() => onInvite({ phone: p.phone ?? "", name: "", relationship: p.relationship })}
                >
                  {t("parents.invite")}
                </Button>
              </Actions>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A row's buttons kept together under the name, the same size, wrapping as a group on a phone (Karen, 2026-12-11). */
function Actions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2 [&>*]:min-w-24">{children}</div>;
}

/** Reach a guardian on her registered number: a WhatsApp chat or a phone call from the clinic phone. */
function ContactLinks({ phone }: { phone: string }) {
  const { t } = useLang();
  return (
    <>
      <ButtonLink variant="secondary" href={whatsappLink(phone)} target="_blank" rel="noreferrer">
        {t("calls.send")}
      </ButtonLink>
      <ButtonLink variant="secondary" href={callLink(phone)}>
        {t("calls.call")}
      </ButtonLink>
    </>
  );
}

function GuardianRow({ childId, g, onSent }: { childId: number; g: Guardian; onSent: (s: Sent) => void }) {
  const { t } = useLang();
  const { invite, reset } = useGuardianEdit(childId);
  const resend = () =>
    invite.mutate(
      { phone: g.phone, name: g.name, relationship: g.relationship },
      { onSuccess: ({ code }) => code && onSent({ kind: "invite", phone: g.phone, code }) },
    );
  const sendReset = () =>
    reset.mutate(g.id, { onSuccess: ({ code }) => code && onSent({ kind: "reset", phone: g.phone, code }) });
  return (
    <li className="grid gap-2 rounded-card bg-surface-sunken px-4 py-3">
      <span className="flex flex-wrap items-center justify-between gap-2">
        <span className="grid">
          <span className="font-bold">
            {g.name} · {t(`guard.rel${g.relationship}`)}
          </span>
          <span className="text-sm tabular-nums" dir="ltr">
            {g.phone}
          </span>
        </span>
        <Pill tone={STATUS_TONE[g.status]}>{t(`guard.status${g.status}`)}</Pill>
      </span>
      {g.status !== "CLOSED" ? (
        <Actions>
          <ContactLinks phone={g.phone} />
          {g.status === "INVITED" ? (
            <Button variant="secondary" disabled={invite.isPending} onClick={resend}>
              {t("guard.resend")}
            </Button>
          ) : null}
          {g.status === "ACTIVE" ? (
            <Button variant="secondary" disabled={reset.isPending} onClick={sendReset}>
              {t("guard.reset")}
            </Button>
          ) : null}
          <CloseControl childId={childId} guardianId={g.id} />
        </Actions>
      ) : null}
    </li>
  );
}

const EMPTY_INVITE: InviteRequest = { phone: "", name: "", relationship: "MOTHER" };

type InviteProps = { childId: number; preset: InviteRequest; onSent: (s: Sent) => void };

function InviteForm({ childId, preset, onSent }: InviteProps) {
  const { t } = useLang();
  const { invite } = useGuardianEdit(childId);
  const empty = EMPTY_INVITE;
  const [form, setForm] = useState(preset);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    invite.mutate(form, {
      onSuccess: ({ code }) => {
        if (code) onSent({ kind: "invite", phone: form.phone, code });
        setForm(empty);
      },
    });
  };
  const code = invite.isError ? errorCodeOf(invite.error) : null;
  const error = code
    ? t(code === "CONFLICT" ? "guard.taken" : code === "VALIDATION_FAILED" ? "guard.badPhone" : "common.error")
    : null;
  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-3 sm:items-end">
      <Field
        label={t("guard.phone")}
        type="tel"
        dir="ltr"
        value={form.phone}
        onChange={(e) => setForm({ ...form, phone: e.target.value })}
        error={error}
      />
      <Field
        label={t("guard.name")}
        maxLength={80}
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
      />
      <SelectField
        label={t("guard.relationship")}
        value={form.relationship}
        onChange={(v) => setForm({ ...form, relationship: v as InviteRequest["relationship"] })}
        options={RELATIONSHIPS.map((r) => ({ value: r, label: t(`guard.rel${r}`) }))}
      />
      <Button type="submit" pending={invite.isPending} disabled={!form.phone.trim() || !form.name.trim()}>
        {t("guard.invite")}
      </Button>
    </form>
  );
}

export function GuardiansCard({ childId }: { childId: number }) {
  const { t } = useLang();
  const query = useGuardians(childId);
  const [sent, setSent] = useState<Sent | null>(null);
  const [preset, setPreset] = useState(EMPTY_INVITE);
  const guardians = query.data?.guardians ?? [];
  return (
    <Card title={t("guard.title")}>
      <div className="grid gap-4">
        {sent ? <CodeBox sent={sent} childId={childId} /> : null}
        {guardians.length === 0 ? <p className="text-text-muted">{t("guard.none")}</p> : null}
        <ul className="grid gap-2">
          {guardians.map((g) => (
            <GuardianRow key={g.id} childId={childId} g={g} onSent={setSent} />
          ))}
        </ul>
        <ParentNumbers childId={childId} onInvite={setPreset} />
        <InviteForm key={`${preset.relationship}${preset.phone}`} childId={childId} preset={preset} onSent={setSent} />
      </div>
    </Card>
  );
}
