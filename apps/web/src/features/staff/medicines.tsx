// The doctor's medicines list (plans B3, RX): search, add, edit, switch off and on, import (medicines.md 2, 9-13).
import type { Medicine } from "@pedo/shared";
import { useState } from "react";
import { Button } from "../../design/button.tsx";
import { Card, Pill } from "../../design/card.tsx";
import { Field } from "../../design/field.tsx";
import { useMedicineEdit, useMedicineOptions } from "../../hooks/use-staff.ts";
import { useLang } from "../../i18n/i18n.ts";
import { Async, Page } from "../guardian/parts.tsx";
import { MedicineForm } from "./medicine-form.tsx";
import { MedicineImport } from "./medicine-import.tsx";

type Shown = "active" | "inactive";

function Rules({ m }: { m: Medicine }) {
  const { t } = useLang();
  if (!m.form) return <Pill tone="attention">{t("med.incomplete")}</Pill>;
  const parts =
    m.form === "OTHER"
      ? [t("med.fixedPart", { dose: `\u2068${m.fixedDose ?? ""}\u2069` })]
      : [
          m.dosePerKgDayMg === null ? null : t("med.perKgDayPart", { n: m.dosePerKgDayMg }),
          m.maxSingleDoseMg === null ? null : t("med.singlePart", { n: m.maxSingleDoseMg }),
          m.maxDailyDoseMg === null ? null : t("med.dailyPart", { n: m.maxDailyDoseMg }),
        ];
  const defaults = [
    m.timesPerDay === null ? null : t("med.timesPart", { n: m.timesPerDay }),
    m.durationDays === null ? null : t("med.daysPart", { n: m.durationDays }),
  ];
  return (
    <span className="grid gap-1 text-sm text-text-muted">
      <span>{[...parts, ...defaults].filter(Boolean).join(" · ")}</span>
      {m.usageNoteAr ? <span dir="rtl">{m.usageNoteAr}</span> : null}
      {m.form && !m.ready && m.active ? <Pill tone="attention">{t("med.incomplete")}</Pill> : null}
    </span>
  );
}

function Row({ m, onEdit }: { m: Medicine; onEdit: () => void }) {
  const { t } = useLang();
  const { setActive } = useMedicineEdit();
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-surface px-4 py-3 shadow-sm">
      <span className="grid min-w-0 gap-1">
        <bdi dir="ltr">
          <span className="text-lg font-extrabold">{m.tradeName}</span>{" "}
          <span className="text-text-muted">{m.strength}</span>
        </bdi>
        <span className="flex flex-wrap items-center gap-2 text-sm">
          {m.nameAr ? <span dir="rtl">{m.nameAr}</span> : null}
          <span dir="ltr">{m.genericName}</span>
          {m.form ? <Pill tone="sky">{t(`med.form.${m.form}`)}</Pill> : null}
          <Pill>{m.group}</Pill>
        </span>
        <Rules m={m} />
      </span>
      <span className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={onEdit}>
          {t("med.edit")}
        </Button>
        <Button
          variant="quiet"
          pending={setActive.isPending}
          onClick={() => setActive.mutate({ id: m.id, active: !m.active })}
        >
          {t(m.active ? "med.switchOff" : "med.switchOn")}
        </Button>
      </span>
    </li>
  );
}

function ShownPicker({ value, onChange }: { value: Shown; onChange: (v: Shown) => void }) {
  const { t } = useLang();
  const chip = (on: boolean) =>
    `min-h-11 rounded-control px-4 font-extrabold ${on ? "bg-primary text-on-primary" : "bg-surface-sunken"}`;
  return (
    <div className="flex flex-wrap gap-2">
      {(["active", "inactive"] as const).map((v) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          className={chip(value === v)}
          onClick={() => onChange(v)}
        >
          {t(v === "active" ? "med.showActive" : "med.showInactive")}
        </button>
      ))}
    </div>
  );
}

export function MedicinesScreen() {
  const { t } = useLang();
  const [text, setText] = useState("");
  const [shown, setShown] = useState<Shown>("active");
  const [editing, setEditing] = useState<Medicine | "new" | null>(null);
  const query = useMedicineOptions(text, shown);
  const groups = query.data?.groups ?? [];
  return (
    <Page title={t("med.title")}>
      {editing ? (
        <Card title={editing === "new" ? t("med.add") : t("med.editing", { name: editing.tradeName })}>
          <MedicineForm medicine={editing === "new" ? null : editing} groups={groups} onDone={() => setEditing(null)} />
        </Card>
      ) : (
        <Button onClick={() => setEditing("new")}>{t("med.add")}</Button>
      )}
      <ShownPicker value={shown} onChange={setShown} />
      <Field label={t("med.search")} type="search" value={text} onChange={(e) => setText(e.target.value)} />
      <Async query={query}>
        {({ medicines }) =>
          medicines.length === 0 ? (
            <Card>{t(shown === "active" ? "med.empty" : "med.inactiveEmpty")}</Card>
          ) : (
            <ul className="grid gap-2">
              {medicines.map((m) => (
                <Row key={m.id} m={m} onEdit={() => setEditing(m)} />
              ))}
            </ul>
          )
        }
      </Async>
      <MedicineImport />
    </Page>
  );
}
