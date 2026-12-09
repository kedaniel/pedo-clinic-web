// After joining, a parent fills in the missing mother's or father's number for her child, or says it is not
// available (roles.md 9). Home shows this instead of its cards until it is done.
import { normalizePhone, type ChildSummary, type ParentPhones } from "@pedo/shared";
import { useState, type FormEvent } from "react";
import { Button } from "../../design/button.tsx";
import { Card } from "../../design/card.tsx";
import { Field } from "../../design/field.tsx";
import { useSetParentPhones } from "../../hooks/use-parent-phones.ts";
import { childName, useLang } from "../../i18n/i18n.ts";

type Parent = ParentPhones["parents"][number]["relationship"];
type Draft = Record<Parent, { phone: string; none: boolean }>;

const EMPTY: Draft = { MOTHER: { phone: "", none: false }, FATHER: { phone: "", none: false } };

/** The parents the app must still ask about; empty when nothing is missing. */
export function missingParents(phones: ParentPhones): Parent[] {
  return phones.parents.filter((p) => p.source === "MISSING").map((p) => p.relationship);
}

export function ParentPhonesForm({ child, missing }: { child: ChildSummary; missing: Parent[] }) {
  const { lang, t } = useLang();
  const save = useSetParentPhones(child.id);
  const [draft, setDraft] = useState(EMPTY);
  const [bad, setBad] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const entries = missing.map((r) => ({ relationship: r, phone: draft[r].none ? null : draft[r].phone }));
    if (entries.some((x) => x.phone !== null && !normalizePhone(x.phone))) return setBad(true);
    setBad(false);
    save.mutate({ entries });
  };
  return (
    <Card tone="sky" title={t("parents.title", { name: childName(lang, child) })}>
      <form onSubmit={submit} className="grid gap-4">
        <p>{t("parents.intro")}</p>
        {missing.map((r) => (
          <div key={r} className="grid gap-2">
            <Field
              label={t(`parents.phone${r}`)}
              type="tel"
              dir="ltr"
              disabled={draft[r].none}
              value={draft[r].phone}
              onChange={(e) => setDraft({ ...draft, [r]: { ...draft[r], phone: e.target.value } })}
            />
            <label className="flex min-h-11 items-center gap-2 font-bold">
              <input
                type="checkbox"
                className="size-5 accent-primary"
                checked={draft[r].none}
                onChange={(e) => setDraft({ ...draft, [r]: { phone: "", none: e.target.checked } })}
              />
              {t("parents.notAvailable")}
            </label>
          </div>
        ))}
        {bad || save.isError ? <p className="font-bold text-text-muted">{t("parents.bad")}</p> : null}
        <Button
          type="submit"
          pending={save.isPending}
          disabled={missing.some((r) => !draft[r].none && !draft[r].phone.trim())}
        >
          {t("common.save")}
        </Button>
      </form>
    </Card>
  );
}
