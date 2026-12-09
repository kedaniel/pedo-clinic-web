// The daily call list (plan C3, vaccinations.md 7-8): what is due in the next 3 days, one row per guardian, with a
// WhatsApp button that writes the reminder in her language on the clinic phone. She presses send.
import type { CallList } from "@pedo/shared";
import { ButtonLink } from "../../design/button.tsx";
import { Card } from "../../design/card.tsx";
import { useCallList } from "../../hooks/use-reception.ts";
import { childName, formatDay, useLang } from "../../i18n/i18n.ts";
import { Async, Page } from "../guardian/parts.tsx";
import { callLink, whatsappLink } from "./reception-models.ts";
import { staffHref } from "./routes.ts";

function Row({ item }: { item: CallList["items"][number] }) {
  const { lang, t } = useLang();
  const what = item.due
    .map((d) =>
      d.vaccine ? t("calls.vaccine", { name: d.vaccine.name, n: d.vaccine.doseNumber }) : t("calls.followUp"),
    )
    .join(" · ");
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-card bg-surface px-4 py-3 shadow-sm">
      <span className="grid flex-1">
        <a href={staffHref({ name: "child", id: item.child.id })} className="text-lg font-extrabold">
          {childName(lang, item.child)}
        </a>
        <span>
          {what} · {formatDay(lang, item.on)}
        </span>
        <span className="text-sm text-text-muted">
          {item.guardian.name} ·{" "}
          <span dir="ltr" className="tabular-nums">
            {item.guardian.phone}
          </span>
        </span>
      </span>
      <ButtonLink href={whatsappLink(item.guardian.phone, item.message)} target="_blank" rel="noreferrer">
        {t("calls.send")}
      </ButtonLink>
      <ButtonLink variant="secondary" href={callLink(item.guardian.phone)}>
        {t("calls.call")}
      </ButtonLink>
    </li>
  );
}

export function CallListScreen() {
  const { t } = useLang();
  const query = useCallList();
  return (
    <Page title={t("calls.title")}>
      <p className="text-text-muted">{t("calls.hint")}</p>
      <Async query={query}>
        {(list) =>
          list.items.length === 0 ? (
            <Card>{t("calls.empty")}</Card>
          ) : (
            <ul className="grid gap-2">
              {list.items.map((item) => (
                <Row key={`${item.guardian.id}-${item.child.id}-${item.on}`} item={item} />
              ))}
            </ul>
          )
        }
      </Async>
    </Page>
  );
}
