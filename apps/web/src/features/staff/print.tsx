// The doctor's print view of a final document (visits.md 8): the same sheet guardians see, with the branch
// letterhead and the signature space, then the browser's print. Arabic or English is chosen here, at the print
// step (Karen, 2026-12-11), starting from the document's language.
import { useState } from "react";
import { Button } from "../../design/button.tsx";
import { useLetterhead } from "../../hooks/use-letterhead.ts";
import { useDocument } from "../../hooks/use-guardian.ts";
import { useLang } from "../../i18n/i18n.ts";
import { Async } from "../guardian/parts.tsx";
import { DocumentSheet } from "../guardian/visits.tsx";
import { staffHref } from "./routes.ts";

type Language = "AR" | "EN";

function LanguagePicker({ value, onChange }: { value: Language; onChange: (v: Language) => void }) {
  const { t } = useLang();
  return (
    <fieldset className="flex flex-wrap items-center gap-2">
      <legend className="me-2 font-bold">{t("doc.language")}</legend>
      {(["AR", "EN"] as const).map((l) => (
        <label
          key={l}
          className={`flex min-h-11 cursor-pointer items-center rounded-control px-4 font-extrabold ${value === l ? "bg-primary text-on-primary" : "bg-surface-sunken"}`}
        >
          <input type="radio" className="sr-only" checked={value === l} onChange={() => onChange(l)} />
          {t(l === "AR" ? "doc.arabic" : "doc.english")}
        </label>
      ))}
    </fieldset>
  );
}

/** Where the doctor fills in what prints around the prescription (visits.md 16). */
function LetterheadLink() {
  const { t } = useLang();
  const letterhead = useLetterhead();
  return (
    <p className="no-print flex flex-wrap items-center gap-2">
      {letterhead.data === null ? <span className="font-bold">{t("head.empty")}</span> : null}
      <a href={staffHref({ name: "letterhead" })} className="font-extrabold text-primary underline">
        {t("head.edit")}
      </a>
    </p>
  );
}

export function PrintScreen({ id }: { id: number }) {
  const { t } = useLang();
  const doc = useDocument(id);
  const [language, setLanguage] = useState<Language | null>(null);
  return (
    <div className="grid gap-4">
      <button type="button" onClick={() => history.back()} className="no-print min-h-11 w-fit font-bold text-primary">
        <span aria-hidden="true" className="inline-block rtl:rotate-180">
          ←
        </span>{" "}
        {t("common.back")}
      </button>
      <Async query={doc}>
        {(data) => (
          <>
            <div className="no-print">
              <LanguagePicker value={language ?? data.language} onChange={setLanguage} />
            </div>
            {data.kind === "PRESCRIPTION" ? <LetterheadLink /> : null}
            <DocumentSheet doc={{ ...data, language: language ?? data.language }} />
            <Button className="no-print" wide onClick={() => window.print()}>
              {t("doc.print")}
            </Button>
          </>
        )}
      </Async>
    </div>
  );
}
