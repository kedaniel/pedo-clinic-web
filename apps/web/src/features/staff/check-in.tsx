// Checks a child in (plan C2, visits.md 1-2): the branch where the visit happens (the child's own by default)
// and the visit type. The visit then shows in the doctor's queue and at the desk.
import type { ChildProfile } from "@pedo/shared";
import { useState } from "react";
import { Button, ButtonLink } from "../../design/button.tsx";
import { Card } from "../../design/card.tsx";
import { SelectField } from "../../design/field.tsx";
import { errorCodeOf } from "../../hooks/errors.ts";
import { useCheckIn, useDesk } from "../../hooks/use-reception.ts";
import { useLang } from "../../i18n/i18n.ts";
import { staffHref } from "./routes.ts";

export function CheckInCard({ child }: { child: ChildProfile }) {
  const { lang, t } = useLang();
  const desk = useDesk();
  const checkIn = useCheckIn();
  const [branchId, setBranchId] = useState(child.branch.id);
  const [typeId, setTypeId] = useState<number | null>(null);
  const types = desk.data?.visitTypes ?? [];
  const visitTypeId = typeId ?? types[0]?.id ?? 0;
  const name = (x: { nameAr: string; nameEn: string }) => (lang === "ar" ? x.nameAr : x.nameEn);
  const already = checkIn.isError && errorCodeOf(checkIn.error) === "CONFLICT";
  return (
    <Card title={t("desk.checkIn")}>
      {checkIn.isSuccess ? (
        <div className="grid gap-2">
          <p role="status" className="font-bold">
            {t("desk.checkedIn")}
          </p>
          <ButtonLink href={staffHref({ name: "desk" })} variant="secondary">
            {t("desk.title")}
          </ButtonLink>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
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
          <Button
            pending={checkIn.isPending}
            disabled={!visitTypeId}
            onClick={() => checkIn.mutate({ childId: child.id, branchId, visitTypeId })}
          >
            {t("desk.checkIn")}
          </Button>
          {checkIn.isError ? <p role="alert">{t(already ? "desk.already" : "common.error")}</p> : null}
        </div>
      )}
    </Card>
  );
}
