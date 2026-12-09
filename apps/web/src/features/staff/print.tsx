// The doctor's print view of a final document (visits.md 8): the same sheet guardians see, with the branch
// letterhead and the signature space, then the browser's print.
import { Button } from "../../design/button.tsx";
import { useDocument } from "../../hooks/use-guardian.ts";
import { useLang } from "../../i18n/i18n.ts";
import { Async } from "../guardian/parts.tsx";
import { DocumentSheet } from "../guardian/visits.tsx";

export function PrintScreen({ id }: { id: number }) {
  const { t } = useLang();
  const doc = useDocument(id);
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
            <DocumentSheet doc={data} />
            <Button className="no-print" wide onClick={() => window.print()}>
              {t("doc.print")}
            </Button>
          </>
        )}
      </Async>
    </div>
  );
}
