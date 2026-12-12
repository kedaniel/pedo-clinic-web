// The staff Children page (plan B1, C1; Karen 2026-12-11): children seen today and recently at the top, then every
// child A to Z, each a link to the profile. The search box narrows the list by name or a guardian's mobile number.
// Rows show name, age and branch only, for the doctor and the receptionist alike. The receptionist also registers.
import { can, type ChildDirectory, type Role } from "@pedo/shared";
import { useState } from "react";
import { Button, ButtonLink } from "../../design/button.tsx";
import { Card } from "../../design/card.tsx";
import { Field } from "../../design/field.tsx";
import { useChildDirectory, useRecentChildren } from "../../hooks/use-staff.ts";
import { formatDay, useLang } from "../../i18n/i18n.ts";
import { Async, Page } from "../guardian/parts.tsx";
import { branchBg } from "./branch-colour.ts";
import { ChildRow } from "./parts.tsx";
import { staffHref } from "./routes.ts";

type Line = ChildDirectory["children"][number] & { lastVisitOn?: string };

function ChildLink({ child, today }: { child: Line; today: string }) {
  const { lang, t } = useLang();
  return (
    <li>
      <a
        href={staffHref({ name: "child", id: child.id })}
        className="flex flex-wrap items-center justify-between gap-2 rounded-card bg-surface px-4 py-3 shadow-sm"
      >
        <ChildRow child={child} today={today} />
        <span className="flex flex-wrap items-center gap-2 text-sm">
          {child.lastVisitOn && child.lastVisitOn !== today ? (
            <span className="text-text-muted">{t("kids.lastVisit", { day: formatDay(lang, child.lastVisitOn) })}</span>
          ) : null}
          <span className={`rounded-control px-3 py-1 font-bold text-text ${branchBg(child.branch.code)}`}>
            {lang === "ar" ? child.branch.nameAr : child.branch.nameEn}
          </span>
        </span>
      </a>
    </li>
  );
}

function Group({ title, items, today }: { title: string; items: Line[]; today: string }) {
  if (items.length === 0) return null;
  return (
    <section className="grid gap-2">
      <h2 className="text-lg font-black">{title}</h2>
      <ul className="grid gap-2">
        {items.map((c) => (
          <ChildLink key={c.id} child={c} today={today} />
        ))}
      </ul>
    </section>
  );
}

function Recent() {
  const { t } = useLang();
  const recent = useRecentChildren();
  if (!recent.data) return null;
  const { today, children } = recent.data;
  return (
    <>
      <Group title={t("kids.today")} items={children.filter((c) => c.lastVisitOn === today)} today={today} />
      <Group title={t("kids.recent")} items={children.filter((c) => c.lastVisitOn !== today)} today={today} />
    </>
  );
}

function Directory({ text }: { text: string }) {
  const { t } = useLang();
  const query = useChildDirectory(text);
  const searching = text.trim().length >= 2;
  const pages = query.data?.pages;
  return (
    <Async query={{ data: pages?.[0], isError: query.isError, refetch: query.refetch }}>
      {(first) => {
        const children = (pages ?? []).flatMap((p) => p.children);
        if (children.length === 0) return <Card>{t("staff.searchEmpty")}</Card>;
        return (
          <section className="grid gap-2">
            <Group title={t(searching ? "kids.found" : "kids.all")} items={children} today={first.today} />
            {query.hasNextPage ? (
              <Button
                variant="secondary"
                className="w-fit"
                pending={query.isFetchingNextPage}
                onClick={() => void query.fetchNextPage()}
              >
                {t("kids.more")}
              </Button>
            ) : null}
          </section>
        );
      }}
    </Async>
  );
}

export function SearchScreen({ role }: { role: Role }) {
  const { t } = useLang();
  const [text, setText] = useState("");
  const searching = text.trim().length >= 2;
  return (
    <Page title={t("staff.children")}>
      {can(role, "child.register") ? (
        <ButtonLink href={staffHref({ name: "register" })} variant="secondary" className="w-fit">
          {t("reg.title")}
        </ButtonLink>
      ) : null}
      <Field
        label={t("staff.search")}
        hint={t("staff.searchHint")}
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {searching ? null : <Recent />}
      <Directory text={text} />
    </Page>
  );
}
