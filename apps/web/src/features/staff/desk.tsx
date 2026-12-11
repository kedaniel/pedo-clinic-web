// The receptionist's desk (plan C2, visits.md 1): today's visits in every branch, whether each bill is
// collected, and the way to each bill. No clinical detail. Children are checked in from their profile.
import type { Desk } from "@pedo/shared";
import { Avatar } from "../../design/art.tsx";
import { ButtonLink } from "../../design/button.tsx";
import { Card, Pill } from "../../design/card.tsx";
import { useDesk } from "../../hooks/use-reception.ts";
import { childName, useLang } from "../../i18n/i18n.ts";
import { Async, Page } from "../guardian/parts.tsx";
import { BranchChips } from "./branch-chips.tsx";
import { staffHref } from "./routes.ts";
import { useSelectedBranch } from "./selected-branch.ts";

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
          <Pill tone={v.seen ? "butter" : v.inRoom ? "mint" : "sky"}>
            {t(v.seen ? "desk.seen" : v.inRoom ? "desk.inRoom" : "desk.waiting")}
          </Pill>
        )}
        <Pill tone={v.collected ? "mint" : "butter"}>{t(v.collected ? "desk.collected" : "desk.toCollect")}</Pill>
      </a>
    </li>
  );
}

function DeskBody({ desk }: { desk: Desk }) {
  const { t } = useLang();
  const chosen = useSelectedBranch();
  const branch = desk.branches.some((b) => b.id === chosen?.id) ? (chosen?.id ?? null) : null;
  const visits = desk.visits.filter((v) => branch === null || v.branchId === branch);
  return (
    <>
      <BranchChips branches={desk.branches} value={branch} />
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
