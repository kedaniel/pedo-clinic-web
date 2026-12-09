// Find any child by name or a guardian's mobile number (plan B1); the receptionist also registers one (C1).
import { can, type Role } from "@pedo/shared";
import { useState } from "react";
import { ButtonLink } from "../../design/button.tsx";
import { Card } from "../../design/card.tsx";
import { Field } from "../../design/field.tsx";
import { useChildSearch } from "../../hooks/use-staff.ts";
import { useLang } from "../../i18n/i18n.ts";
import { Async, Page } from "../guardian/parts.tsx";
import { ChildRow } from "./parts.tsx";
import { staffHref } from "./routes.ts";

export function SearchScreen({ role }: { role: Role }) {
  const { t } = useLang();
  const [text, setText] = useState("");
  const query = useChildSearch(text);
  return (
    <Page title={t("staff.children")}>
      {can(role, "child.register") ? (
        <ButtonLink href={staffHref({ name: "register" })} variant="secondary" className="w-fit">
          {t("reg.title")}
        </ButtonLink>
      ) : null}
      <Field label={t("staff.search")} type="search" value={text} autoFocus onChange={(e) => setText(e.target.value)} />
      {text.trim().length < 2 ? (
        <p className="text-text-muted">{t("staff.searchHint")}</p>
      ) : (
        <Async query={query}>
          {(found) =>
            found.children.length === 0 ? (
              <Card>{t("staff.searchEmpty")}</Card>
            ) : (
              <ul className="grid gap-2">
                {found.children.map((c) => (
                  <li key={c.id}>
                    <a
                      href={staffHref({ name: "child", id: c.id })}
                      className="block rounded-card bg-surface px-4 py-3 shadow-sm"
                    >
                      <ChildRow child={c} today={found.today} />
                    </a>
                  </li>
                ))}
              </ul>
            )
          }
        </Async>
      )}
    </Page>
  );
}
