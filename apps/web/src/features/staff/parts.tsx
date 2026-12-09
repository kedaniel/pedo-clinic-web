// Pieces the staff screens share: the strong allergy banner (ui.md 6, medicines.md 6) and a child's line.
import { FOODS, type ChildProfile } from "@pedo/shared";
import { Avatar } from "../../design/art.tsx";
import { childName, useLang, type Lang } from "../../i18n/i18n.ts";
import { ageText } from "../guardian/models.ts";

type Allergy = NonNullable<ChildProfile["allergies"]>[number];

export function allergyName(lang: Lang, a: Allergy): string {
  if (a.medicine) return a.medicine;
  const food = FOODS.find((f) => f.code === a.foodCode);
  return food ? food[lang] : (a.otherFood ?? "");
}

/** Red and impossible to miss on every clinical screen; staff only (guardians get the calm amber card). */
export function AllergyBanner({ allergies }: { allergies: Allergy[] }) {
  const { lang, t } = useLang();
  if (allergies.length === 0) return null;
  return (
    <p role="alert" className="rounded-card bg-danger px-5 py-3 text-lg font-black text-on-danger">
      <span aria-hidden="true">⚠ </span>
      {t("staff.allergyBanner", { list: allergies.map((a) => allergyName(lang, a)).join(lang === "ar" ? "، " : ", ") })}
    </p>
  );
}

type ChildLine = {
  nameAr: string;
  nameEn: string | null;
  birthDate: string;
  avatar: string;
  colour: string;
};

/** Avatar, name and age: how a child appears in lists. */
export function ChildRow({ child, today }: { child: ChildLine; today: string }) {
  const { lang, t } = useLang();
  const age = ageText(child.birthDate, today);
  return (
    <span className="flex items-center gap-3">
      <Avatar kind={child.avatar} colour={child.colour} size={44} />
      <span className="grid">
        <span className="text-lg font-extrabold">{childName(lang, child)}</span>
        <span className="text-sm text-text-muted">{t("staff.age", { age: t(age.key, age.vars) })}</span>
      </span>
    </span>
  );
}
