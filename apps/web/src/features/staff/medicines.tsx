// The doctor's medicines list (plan B3): search, add, edit and import (medicines.md 2).
import type { Medicine } from "@pedo/shared";
import { useState } from "react";
import { Button } from "../../design/button.tsx";
import { Card, Pill } from "../../design/card.tsx";
import { Field } from "../../design/field.tsx";
import { useMedicineOptions } from "../../hooks/use-staff.ts";
import { useLang } from "../../i18n/i18n.ts";
import { Async, Page } from "../guardian/parts.tsx";
import { MedicineForm } from "./medicine-form.tsx";
import { MedicineImport } from "./medicine-import.tsx";

function Doses({ m }: { m: Medicine }) {
  const { t } = useLang();
  const parts = [
    m.dosePerKgMg === null ? null : t("med.perKgPart", { n: m.dosePerKgMg }),
    m.maxSingleDoseMg === null ? null : t("med.singlePart", { n: m.maxSingleDoseMg }),
    m.maxDailyDoseMg === null ? null : t("med.dailyPart", { n: m.maxDailyDoseMg }),
  ].filter(Boolean);
  return <span className="text-sm text-text-muted">{parts.length ? parts.join(" · ") : t("med.noDoses")}</span>;
}

export function MedicinesScreen() {
  const { t } = useLang();
  const [text, setText] = useState("");
  const [editing, setEditing] = useState<Medicine | "new" | null>(null);
  const query = useMedicineOptions(text, true);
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
      <Field label={t("med.search")} type="search" value={text} onChange={(e) => setText(e.target.value)} />
      <Async query={query}>
        {({ medicines }) =>
          medicines.length === 0 ? (
            <Card>{t("med.empty")}</Card>
          ) : (
            <ul className="grid gap-2">
              {medicines.map((m) => (
                <li
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-surface px-4 py-3 shadow-sm"
                >
                  <span className="grid gap-1">
                    <span>
                      <span className="text-lg font-extrabold">{m.tradeName}</span>{" "}
                      <span className="text-text-muted">{m.strength}</span>
                    </span>
                    <span className="flex flex-wrap items-center gap-2 text-sm">
                      {m.genericName} <Pill>{m.group}</Pill>
                    </span>
                    <Doses m={m} />
                  </span>
                  <Button variant="secondary" onClick={() => setEditing(m)}>
                    {t("med.edit")}
                  </Button>
                </li>
              ))}
            </ul>
          )
        }
      </Async>
      <MedicineImport />
    </Page>
  );
}
