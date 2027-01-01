// Registers a child, by the doctor or the receptionist (DR-72; plan C1, roles.md 2-4): Arabic name (English
// optional), birth date, sex, branch and an avatar with a colour (ui.md 2, 9). Then the profile opens, where the
// receptionist invites the guardians.
import { AVATARS, CHILD_COLOURS, type RegisterChildRequest } from "@pedo/shared";
import { useState, type FormEvent } from "react";
import { Avatar } from "../../design/art.tsx";
import { Button } from "../../design/button.tsx";
import { Card } from "../../design/card.tsx";
import { DateField } from "../../design/date-field.tsx";
import { Field, SelectField } from "../../design/field.tsx";
import { useDesk, useRegisterChild } from "../../hooks/use-reception.ts";
import { useLang } from "../../i18n/i18n.ts";
import { Page } from "../guardian/parts.tsx";
import { localToday } from "./finance-models.ts";
import { birthDateIssue } from "./reception-models.ts";
import { staffHref } from "./routes.ts";

type Draft = Omit<RegisterChildRequest, "nameEn" | "branchId"> & { nameEn: string; branchId: number };

function AvatarPicker({ draft, set }: { draft: Draft; set: (d: Partial<Draft>) => void }) {
  const { t } = useLang();
  const choice = (on: boolean) => `rounded-full p-1 ${on ? "ring-4 ring-primary" : ""}`;
  return (
    <fieldset className="grid gap-2">
      <legend className="font-bold">{t("reg.avatar")}</legend>
      <div className="flex flex-wrap gap-2">
        {AVATARS.map((a) => (
          <button
            key={a}
            type="button"
            aria-label={a}
            aria-pressed={draft.avatar === a}
            className={choice(draft.avatar === a)}
            onClick={() => set({ avatar: a })}
          >
            <Avatar kind={a} colour={draft.colour} size={56} />
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {CHILD_COLOURS.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={c}
            aria-pressed={draft.colour === c}
            className={choice(draft.colour === c)}
            onClick={() => set({ colour: c })}
          >
            <Avatar kind={draft.avatar} colour={c} size={40} />
          </button>
        ))}
      </div>
    </fieldset>
  );
}

type Branch = { id: number; nameAr: string; nameEn: string };

function Pickers({ draft, set, branches }: { draft: Draft; set: (d: Partial<Draft>) => void; branches: Branch[] }) {
  const { lang, t } = useLang();
  return (
    <>
      <SelectField
        label={t("reg.sex")}
        value={draft.sex}
        onChange={(v) => set({ sex: v as Draft["sex"] })}
        options={[
          { value: "FEMALE", label: t("reg.girl") },
          { value: "MALE", label: t("reg.boy") },
        ]}
      />
      <SelectField
        label={t("fin.branch")}
        value={String(draft.branchId)}
        onChange={(v) => set({ branchId: Number(v) })}
        options={branches.map((b) => ({ value: String(b.id), label: lang === "ar" ? b.nameAr : b.nameEn }))}
      />
    </>
  );
}

function emptyDraft(branches: Branch[]): Draft {
  const branchId = branches[0]?.id ?? 0;
  return { nameAr: "", nameEn: "", birthDate: "", sex: "FEMALE", branchId, avatar: "bunny", colour: "mint" };
}

function RegisterForm({ branches }: { branches: Branch[] }) {
  const { t } = useLang();
  const register = useRegisterChild();
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(branches));
  const set = (d: Partial<Draft>) => setDraft((old) => ({ ...old, ...d }));
  const [tried, setTried] = useState(false);
  const noName = draft.nameAr.trim() === "";
  const birth = birthDateIssue(draft.birthDate, localToday());
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (noName || birth) return;
    const body = { ...draft, nameEn: draft.nameEn.trim() || null };
    register.mutate(body, { onSuccess: ({ id }) => window.location.assign(staffHref({ name: "child", id })) });
  };
  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <Field
        label={t("reg.nameAr")}
        dir="rtl"
        maxLength={80}
        value={draft.nameAr}
        onChange={(e) => set({ nameAr: e.target.value })}
        error={tried && noName ? t("reg.needName") : null}
      />
      <Field
        label={t("reg.nameEn")}
        dir="ltr"
        maxLength={80}
        value={draft.nameEn}
        onChange={(e) => set({ nameEn: e.target.value })}
      />
      <DateField
        label={t("reg.birthDate")}
        max={localToday()}
        value={draft.birthDate}
        onChange={(day) => set({ birthDate: day })}
        error={birth === "FUTURE" || (tried && birth) ? t(`reg.birth${birth}`) : null}
      />
      <Pickers draft={draft} set={set} branches={branches} />
      <AvatarPicker draft={draft} set={set} />
      <Button type="submit" pending={register.isPending}>
        {t("reg.save")}
      </Button>
      {register.isError ? <p role="alert">{t("common.error")}</p> : null}
    </form>
  );
}

export function RegisterChildScreen() {
  const { t } = useLang();
  const desk = useDesk();
  return (
    <Page title={t("reg.title")} back={staffHref({ name: "children" })}>
      <Card>{desk.data ? <RegisterForm branches={desk.data.branches} /> : <p>{t("common.loading")}</p>}</Card>
    </Page>
  );
}
