// The receptionist's desk (plan C2, visits.md 1): today's visits in every branch, whether each bill is
// collected, and the way to each bill. No clinical detail. Children are checked in from their profile.
import type { Desk } from "@pedo/shared";
import { useState } from "react";
import { Avatar } from "../../design/art.tsx";
import { ButtonLink } from "../../design/button.tsx";
import { Card, Pill } from "../../design/card.tsx";
import { useDesk } from "../../hooks/use-reception.ts";
import { childName, useLang } from "../../i18n/i18n.ts";
import { Async, Page } from "../guardian/parts.tsx";
import { staffHref } from "./routes.ts";

const pill = (on: boolean) =>
  `flex min-h-11 items-center rounded-control px-4 font-extrabold ${on ? "bg-primary text-on-primary" : "bg-surface-sunken"}`;

function VisitRow({ v, desk }: { v: Desk["visits"][number]; desk: Desk }) {
  const { lang, t } = useLang();
  const branch = desk.branches.find((b) => b.id === v.branchId);
  const time = new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
    hour: "numeric",
    minute: "2-digit",
  });
  return (
    <li>
      <a
        href={staffHref({ name: "bill", id: v.id })}
        className="flex flex-wrap items-center gap-3 rounded-card bg-surface px-4 py-3 shadow-sm"
      >
        <Avatar kind={v.child.avatar} colour={v.child.colour} size={44} />
        <span className="grid flex-1">
          <span className="text-lg font-extrabold">{childName(lang, v.child)}</span>
          <span className="text-sm text-text-muted">
            {lang === "ar" ? v.visitType.nameAr : v.visitType.nameEn} ·{" "}
            {lang === "ar" ? branch?.nameAr : branch?.nameEn} ·{" "}
            {t("staff.openedAt", { time: time.format(new Date(v.openedAt)) })}
          </span>
        </span>
        {v.collected ? null : (
          <Pill tone={v.inRoom ? "mint" : "sky"}>{t(v.inRoom ? "desk.inRoom" : "desk.waiting")}</Pill>
        )}
        <Pill tone={v.collected ? "mint" : "butter"}>{t(v.collected ? "desk.collected" : "desk.toCollect")}</Pill>
      </a>
    </li>
  );
}

function DeskBody({ desk }: { desk: Desk }) {
  const { lang, t } = useLang();
  const [branch, setBranch] = useState<number | null>(null);
  const visits = desk.visits.filter((v) => branch === null || v.branchId === branch);
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={branch === null}
          className={pill(branch === null)}
          onClick={() => setBranch(null)}
        >
          {t("staff.allBranches")}
        </button>
        {desk.branches.map((b) => (
          <button
            key={b.id}
            type="button"
            aria-pressed={branch === b.id}
            className={pill(branch === b.id)}
            onClick={() => setBranch(b.id)}
          >
            {lang === "ar" ? b.nameAr : b.nameEn}
          </button>
        ))}
      </div>
      {visits.length === 0 ? (
        <Card>{t("desk.empty")}</Card>
      ) : (
        <ul className="grid gap-2">
          {visits.map((v) => (
            <VisitRow key={v.id} v={v} desk={desk} />
          ))}
        </ul>
      )}
    </>
  );
}

export function DeskScreen() {
  const { t } = useLang();
  const query = useDesk();
  return (
    <Page title={t("desk.title")}>
      <p className="text-text-muted">{t("desk.hint")}</p>
      <div className="flex flex-wrap gap-2">
        <ButtonLink href={staffHref({ name: "children" })}>{t("desk.checkIn")}</ButtonLink>
        <ButtonLink href={staffHref({ name: "register" })} variant="secondary">
          {t("reg.title")}
        </ButtonLink>
      </div>
      <Async query={query}>{(desk) => <DeskBody desk={desk} />}</Async>
    </Page>
  );
}
