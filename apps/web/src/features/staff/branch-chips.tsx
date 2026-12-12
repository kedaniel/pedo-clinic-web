// The branch chips on the queue and the desk: each branch in its own colour, the chosen one ringed, and the choice
// remembered so every staff page can show the branch stripe.
import { useLang } from "../../i18n/i18n.ts";
import { branchBg } from "./branch-colour.ts";
import { selectBranch } from "./selected-branch.ts";

type Branch = { id: number; code: string; nameAr: string; nameEn: string };

export function BranchChips({ branches, value }: { branches: Branch[]; value: number | null }) {
  const { lang, t } = useLang();
  const chip = (id: number | null, label: string, bg: string, choice: Branch | null) => (
    <button
      key={id ?? "all"}
      type="button"
      aria-pressed={value === id}
      onClick={() => selectBranch(choice ? { id: choice.id, code: choice.code } : null)}
      className={`min-h-11 rounded-control px-4 font-extrabold ${value === id ? "bg-primary text-on-primary" : `${bg} text-text`}`}
    >
      {label}
    </button>
  );
  return (
    <div className="flex flex-wrap gap-2">
      {chip(null, t("staff.allBranches"), "bg-surface-sunken", null)}
      {branches.map((b) => chip(b.id, lang === "ar" ? b.nameAr : b.nameEn, branchBg(b.code), b))}
    </div>
  );
}
