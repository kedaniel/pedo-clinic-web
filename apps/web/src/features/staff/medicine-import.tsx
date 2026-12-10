// The one-time spreadsheet import (medicines.md 2): a CSV with a fixed header; bad lines come back by number.
import { MEDICINE_CSV_COLUMNS } from "@pedo/shared";
import { Card } from "../../design/card.tsx";
import { useMedicineEdit } from "../../hooks/use-staff.ts";
import { useLang } from "../../i18n/i18n.ts";

export function MedicineImport() {
  const { t } = useLang();
  const { importCsv } = useMedicineEdit();
  const pick = async (file: File | undefined) => {
    if (file) importCsv.mutate(await file.text());
  };
  const result = importCsv.data;
  return (
    <Card title={t("med.import")}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
        <p>{t("med.importHow")}</p>
        <code dir="ltr" className="block rounded-card break-all bg-surface-sunken px-3 py-2 text-sm">
          {MEDICINE_CSV_COLUMNS.join(",")}
        </code>
        <label className="grid gap-1">
          <span className="font-bold">{t("med.importFile")}</span>
          <input
            type="file"
            accept=".csv,text/csv"
            disabled={importCsv.isPending}
            onChange={(e) => void pick(e.target.files?.[0])}
            className="min-h-12 w-full min-w-0"
          />
        </label>
        {importCsv.isError ? <p role="alert">{t("common.error")}</p> : null}
        {result ? (
          <div role="status" className="grid gap-1">
            <p className="font-bold">{t("med.importDone", { created: result.created, updated: result.updated })}</p>
            {result.errors.map((e) => (
              <p key={e.line} className="text-sm">
                {t("med.importLine", { line: e.line, message: e.message })}
              </p>
            ))}
          </div>
        ) : null}
      </div>
    </Card>
  );
}
