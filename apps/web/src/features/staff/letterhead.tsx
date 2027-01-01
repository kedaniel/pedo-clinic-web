// The doctor types what prints around every prescription (visits.md 16): the name, titles in Arabic, branch
// addresses and phones in Arabic (the sheet Karen approved keeps these in Arabic in both print languages), the WhatsApp number and two logos. Stored in the database, never in the public code.
import { normalizePhone, type Letterhead } from "@pedo/shared";
import { useState, type FormEvent } from "react";
import { Button } from "../../design/button.tsx";
import { Card } from "../../design/card.tsx";
import { Field } from "../../design/field.tsx";
import { useLetterhead, useSaveLetterhead } from "../../hooks/use-letterhead.ts";
import { useLang } from "../../i18n/i18n.ts";
import { Page } from "../guardian/parts.tsx";
import { TextBox } from "./document-form.tsx";
import { logoOf } from "./logo.ts";

type Draft = Omit<Letterhead, "whatsappPhone"> & { whatsappPhone: string };
type Set = (d: Partial<Draft>) => void;

const EMPTY: Draft = {
  nameAr: "",
  nameEn: "",
  titles: "",
  contacts: "",
  whatsappPhone: "",
  doctorLogo: null,
  clinicLogo: null,
};

function LogoField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string | null;
  onChange: (v: string | null) => void;
}) {
  const { t } = useLang();
  const [bad, setBad] = useState(false);
  const pick = async (file: File | undefined) => {
    if (!file) return;
    const url = await logoOf(file);
    setBad(url === null);
    if (url) onChange(url);
  };
  return (
    <div className="grid content-start gap-2">
      <span className="font-bold">{label}</span>
      {value ? <img src={value} alt={label} className="h-24 w-fit rounded-card border-2 border-border" /> : null}
      <span className="flex flex-wrap gap-2">
        <label className="flex min-h-11 w-fit cursor-pointer items-center rounded-control border-2 border-border px-4 font-extrabold focus-within:outline-2 focus-within:outline-focus">
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label={`${label}: ${t("head.choose")}`}
            onChange={(e) => void pick(e.target.files?.[0])}
          />
          {t("head.choose")}
        </label>
        {value ? (
          <Button variant="quiet" onClick={() => onChange(null)}>
            {t("head.remove")}
          </Button>
        ) : null}
      </span>
      {bad ? <p role="alert">{t("head.badPicture")}</p> : null}
    </div>
  );
}

function Texts({ draft, set }: { draft: Draft; set: Set }) {
  const { t } = useLang();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field
        label={t("head.nameAr")}
        dir="rtl"
        maxLength={80}
        value={draft.nameAr}
        onChange={(e) => set({ nameAr: e.target.value })}
      />
      <Field
        label={t("head.nameEn")}
        dir="ltr"
        maxLength={80}
        value={draft.nameEn}
        onChange={(e) => set({ nameEn: e.target.value })}
      />
      <TextBox label={t("head.titles")} rows={5} value={draft.titles} onChange={(v) => set({ titles: v })} />
      <TextBox label={t("head.contacts")} rows={7} value={draft.contacts} onChange={(v) => set({ contacts: v })} />
      <p className="text-sm text-text-muted sm:col-span-2">{t("head.contactsHint")}</p>
    </div>
  );
}

function LetterheadForm({ saved }: { saved: Letterhead | null }) {
  const { t } = useLang();
  const save = useSaveLetterhead();
  const [draft, setDraft] = useState<Draft>(saved ? { ...saved, whatsappPhone: saved.whatsappPhone ?? "" } : EMPTY);
  const [tried, setTried] = useState(false);
  const set: Set = (d) => {
    save.reset();
    setDraft((old) => ({ ...old, ...d }));
  };
  const noName = !draft.nameAr.trim() || !draft.nameEn.trim();
  const phone = draft.whatsappPhone.trim() ? normalizePhone(draft.whatsappPhone) : null;
  const badPhone = draft.whatsappPhone.trim() !== "" && phone === null;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!noName && !badPhone) save.mutate({ ...draft, whatsappPhone: phone });
  };
  return (
    <form onSubmit={submit} className="grid gap-4">
      <Texts draft={draft} set={set} />
      <Field
        label={t("head.whatsapp")}
        dir="ltr"
        inputMode="tel"
        value={draft.whatsappPhone}
        onChange={(e) => set({ whatsappPhone: e.target.value })}
        error={tried && badPhone ? t("head.phoneInvalid") : null}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <LogoField label={t("head.doctorLogo")} value={draft.doctorLogo} onChange={(v) => set({ doctorLogo: v })} />
        <LogoField label={t("head.clinicLogo")} value={draft.clinicLogo} onChange={(v) => set({ clinicLogo: v })} />
      </div>
      {tried && noName ? <p role="alert">{t("head.needName")}</p> : null}
      {save.isError ? <p role="alert">{t("common.error")}</p> : null}
      {save.isSuccess ? <p role="status">✓ {t("head.saved")}</p> : null}
      <Button type="submit" className="w-fit" pending={save.isPending}>
        {t("common.save")}
      </Button>
    </form>
  );
}

export function LetterheadScreen() {
  const { t } = useLang();
  const query = useLetterhead();
  return (
    <Page title={t("head.title")} back="#/queue">
      <Card>
        <p className="mb-4 text-text-muted">{t("head.intro")}</p>
        {query.data === undefined ? (
          <p>{t(query.isError ? "common.error" : "common.loading")}</p>
        ) : (
          <LetterheadForm saved={query.data} />
        )}
      </Card>
    </Page>
  );
}
