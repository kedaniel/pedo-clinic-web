// The child's profile for guardians (plan A2): calm amber allergy card (ui.md 10), long-term conditions, and
// the first-foods checklist she ticks herself (medicines.md 8).
import { FOODS, type ChildProfile, type FoodCode } from "@pedo/shared";
import { Avatar } from "../../design/art.tsx";
import { Card, Callout } from "../../design/card.tsx";
import { useChildProfile, useFoodTick, useMyChildren } from "../../hooks/use-guardian.ts";
import { childName, formatDay, useLang, type Lang } from "../../i18n/i18n.ts";
import { Async, Page } from "./parts.tsx";
import { useSelectedChild } from "./selected-child.ts";

function allergyWhat(lang: Lang, a: NonNullable<ChildProfile["allergies"]>[number]): string {
  if (a.medicine) return a.medicine;
  const food = FOODS.find((f) => f.code === a.foodCode);
  return food ? food[lang] : (a.otherFood ?? "");
}

function Allergies({ child }: { child: ChildProfile }) {
  const { lang, t } = useLang();
  const name = childName(lang, child);
  if (!child.allergies?.length) return <Card tone="mint">{t("profile.noAllergies")}</Card>;
  return (
    <section className="grid gap-2" aria-label={t("profile.allergiesTitle")}>
      {child.allergies.map((a) => (
        <Callout key={a.id} icon="⚠">
          {t("profile.allergy", { name, what: allergyWhat(lang, a) })}
        </Callout>
      ))}
    </section>
  );
}

function Foods({ child }: { child: ChildProfile }) {
  const { lang, t } = useLang();
  const tick = useFoodTick(child.id);
  const tried = new Map((child.foodsTried ?? []).map((f) => [f.foodCode, f.triedOn]));
  const toggle = (code: FoodCode) => tick.mutate({ code, triedOn: tried.has(code) ? null : child.today });
  return (
    <Card title={t("profile.foods")} tone="butter">
      <p className="mb-3">{t("profile.foodsIntro", { name: childName(lang, child) })}</p>
      <ul className="grid gap-2">
        {FOODS.map((food) => {
          const on = tried.get(food.code);
          return (
            <li key={food.code}>
              <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-card bg-surface px-4 py-2">
                <input
                  type="checkbox"
                  className="h-6 w-6 accent-primary"
                  checked={Boolean(on)}
                  disabled={tick.isPending}
                  onChange={() => toggle(food.code)}
                />
                <span className="font-extrabold">{food[lang]}</span>
                {on ? (
                  <span className="ms-auto text-sm text-text-muted">
                    {t("profile.triedOn", { date: formatDay(lang, on) })}
                  </span>
                ) : null}
              </label>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function Profile({ child }: { child: ChildProfile }) {
  const { lang, t } = useLang();
  const name = childName(lang, child);
  return (
    <Page title={t("profile.title", { name })} back="#/home">
      <div className="flex items-center gap-4">
        <Avatar kind={child.avatar} colour={child.colour} size={72} />
        <div className="text-text-muted">
          <p className="font-bold">{t("profile.born", { date: formatDay(lang, child.birthDate) })}</p>
          <p>{t("profile.branch", { branch: lang === "en" ? child.branch.nameEn : child.branch.nameAr })}</p>
        </div>
      </div>
      <Allergies child={child} />
      <Card title={t("profile.chronic")} tone="sky">
        {child.chronic?.length ? (
          <ul className="list-disc ps-5">
            {child.chronic.map((c) => (
              <li key={c.id}>{c.name}</li>
            ))}
          </ul>
        ) : (
          <p>{t("profile.noChronic")}</p>
        )}
      </Card>
      <Foods child={child} />
    </Page>
  );
}

function ProfileOf({ id }: { id: number }) {
  const profile = useChildProfile(id);
  return <Async query={profile}>{(child) => <Profile child={child} />}</Async>;
}

export function ProfileScreen() {
  const children = useMyChildren();
  const current = useSelectedChild(children.data?.children);
  return <Async query={children}>{() => (current ? <ProfileOf id={current.id} /> : null)}</Async>;
}
