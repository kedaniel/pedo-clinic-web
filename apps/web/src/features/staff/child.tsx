// A child's profile for the doctor (plan B1): the red allergy banner, allergies and long-term conditions he
// records, the first foods the family ticked (medicines.md 6-8) and the vaccine plan (vaccinations.md 3-5).
// The receptionist sees only the header, check-in and the guardians (plan C, roles.md 2). Both check children in
// (DR-71); only the receptionist invites guardians.
import { GrowthCard } from "../growth/growth-card.tsx";
import { can, FOODS, type ChildProfile, type Role } from "@pedo/shared";
import { useState, type FormEvent } from "react";
import { Avatar } from "../../design/art.tsx";
import { Button, ButtonLink } from "../../design/button.tsx";
import { Card } from "../../design/card.tsx";
import { Field } from "../../design/field.tsx";
import { errorCodeOf } from "../../hooks/errors.ts";
import { useChildProfile } from "../../hooks/use-guardian.ts";
import { useMedicalEdit } from "../../hooks/use-staff.ts";
import { childName, formatDay, useLang } from "../../i18n/i18n.ts";
import { ageText } from "../guardian/models.ts";
import { Async, Page } from "../guardian/parts.tsx";
import { AllergyForm } from "./allergy-form.tsx";
import { CheckInCard } from "./check-in.tsx";
import { GuardiansCard } from "./guardians.tsx";
import { ChildVaccines } from "./child-vaccines.tsx";
import { VisitHistory } from "./history.tsx";
import { AllergyBanner, allergyName } from "./parts.tsx";
import { staffHref } from "./routes.ts";

function Header({ child }: { child: ChildProfile }) {
  const { lang, t } = useLang();
  const age = ageText(child.birthDate, child.today);
  return (
    <div className="flex items-center gap-4">
      <Avatar kind={child.avatar} colour={child.colour} size={72} />
      <div className="grid">
        <h1 className="text-2xl font-black">{childName(lang, child)}</h1>
        <p className="text-text-muted">
          {t("staff.age", { age: t(age.key, age.vars) })} ·{" "}
          {t("staff.branch", { branch: lang === "ar" ? child.branch.nameAr : child.branch.nameEn })}
        </p>
      </div>
    </div>
  );
}

function RemovableList({
  items,
  empty,
  onRemove,
  pending,
}: {
  items: { id: number; label: string }[];
  empty: string;
  onRemove: (id: number) => void;
  pending: boolean;
}) {
  const { t } = useLang();
  if (items.length === 0) return <p className="text-text-muted">{empty}</p>;
  return (
    <ul className="grid gap-2">
      {items.map((item) => (
        <li key={item.id} className="flex items-center justify-between gap-3 rounded-card bg-surface-sunken px-4 py-2">
          <span className="font-bold">{item.label}</span>
          <Button
            variant="quiet"
            disabled={pending}
            aria-label={t("staff.removeNamed", { name: item.label })}
            onClick={() => onRemove(item.id)}
          >
            {t("staff.remove")}
          </Button>
        </li>
      ))}
    </ul>
  );
}

function ChronicForm({ childId }: { childId: number }) {
  const { t } = useLang();
  const { addChronic } = useMedicalEdit(childId);
  const [name, setName] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim()) addChronic.mutate(name.trim(), { onSuccess: () => setName("") });
  };
  const error = addChronic.isError
    ? t(errorCodeOf(addChronic.error) === "CONFLICT" ? "staff.duplicate" : "common.error")
    : null;
  return (
    <form onSubmit={submit} className="grid grid-cols-[minmax(0,1fr)] gap-2">
      <Field
        label={t("staff.chronicName")}
        value={name}
        maxLength={100}
        onChange={(e) => setName(e.target.value)}
        error={error}
      />
      <Button type="submit" variant="secondary" pending={addChronic.isPending} disabled={!name.trim()}>
        {t("staff.addChronic")}
      </Button>
    </form>
  );
}

function Medical({ child }: { child: ChildProfile }) {
  const { lang, t } = useLang();
  const { remove } = useMedicalEdit(child.id);
  const allergies = child.allergies ?? [];
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title={t("staff.allergies")}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
          <RemovableList
            items={allergies.map((a) => ({ id: a.id, label: allergyName(lang, a) }))}
            empty={t("staff.noAllergies")}
            pending={remove.isPending}
            onRemove={(id) => remove.mutate({ what: "allergies", id })}
          />
          <AllergyForm childId={child.id} />
        </div>
      </Card>
      <Card title={t("staff.chronic")}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
          <RemovableList
            items={(child.chronic ?? []).map((c) => ({ id: c.id, label: c.name }))}
            empty={t("staff.noChronic")}
            pending={remove.isPending}
            onRemove={(id) => remove.mutate({ what: "chronic", id })}
          />
          <ChronicForm childId={child.id} />
        </div>
      </Card>
      <Card title={t("staff.foods")}>
        {child.foodsTried?.length ? (
          <ul className="grid gap-1">
            {child.foodsTried.map((f) => {
              const food = FOODS.find((x) => x.code === f.foodCode);
              return (
                <li key={f.foodCode}>
                  {t("staff.foodOn", { food: food ? food[lang] : f.foodCode, day: formatDay(lang, f.triedOn) })}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-text-muted">{t("staff.noFoods")}</p>
        )}
      </Card>
    </div>
  );
}

function ClinicalPart({ child }: { child: ChildProfile }) {
  return (
    <>
      <AllergyBanner allergies={child.allergies ?? []} />
      <VisitHistory childId={child.id} />
      <GrowthCard child={child} mode="doctor" />
      <Medical child={child} />
      <ChildVaccines childId={child.id} />
    </>
  );
}

/** The doctor sees the clinical profile; the receptionist checks the child in and manages the guardians. */
export function StaffChildScreen({ id, role }: { id: number; role: Role }) {
  const { t } = useLang();
  const query = useChildProfile(id);
  const back = staffHref({ name: can(role, "visit.readClinical") ? "queue" : "children" });
  return (
    <Page back={back}>
      <Async query={query}>
        {(child) => (
          <>
            <Header child={child} />
            {can(role, "vaccine.readTimeline") ? (
              <ButtonLink
                href={staffHref({ name: "vaccine-card", id: child.id })}
                variant="secondary"
                className="no-print w-fit"
              >
                {t("card.print")}
              </ButtonLink>
            ) : null}
            {can(role, "visit.open") ? <CheckInCard child={child} role={role} /> : null}
            {can(role, "guardian.invite") ? <GuardiansCard childId={child.id} /> : null}
            {child.allergies !== null ? <ClinicalPart child={child} /> : null}
            {child.allergies === null && !can(role, "visit.open") ? <Card>{t("staff.notAllowed")}</Card> : null}
          </>
        )}
      </Async>
    </Page>
  );
}
