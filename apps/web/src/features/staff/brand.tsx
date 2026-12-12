// The staff header brand (Karen, 2026-12-11): the sign-in page's own scene as a small logo, the clinic name and the
// signed-in staff member's name. Illustrations stay in the menu header and the welcome band only.
import { HeroScene } from "../../design/art.tsx";
import { useSession } from "../../hooks/use-session.ts";
import { useLang } from "../../i18n/i18n.ts";
import { branchBg, hasBranchColour } from "./branch-colour.ts";
import { useSelectedBranch } from "./selected-branch.ts";

/** The 44 px logo: the sign-in scene on butter in a rounded square. Decorative. */
function BrandMark() {
  return (
    <span aria-hidden="true" className="block size-11 shrink-0 overflow-hidden rounded-xl bg-butter">
      <HeroScene className="size-full" crop="216 46 74 74" />
    </span>
  );
}

/** Logo, clinic name and the signed-in name. `compact` is the phone's 56 px top bar. */
export function BrandBlock({ compact = false }: { compact?: boolean }) {
  const { t } = useLang();
  const name = useSession()?.user.name ?? "";
  return (
    <div className={`flex min-w-0 items-center gap-3 ${compact ? "" : "rounded-[20px] bg-brand-cream p-3"}`}>
      <BrandMark />
      <span className="grid min-w-0">
        <span className={`truncate leading-tight font-black ${compact ? "text-base" : "text-lg"}`}>{t("appName")}</span>
        {name ? <span className="truncate text-sm font-bold text-text-muted">{name}</span> : null}
      </span>
    </div>
  );
}

/** A 4 px stripe in the chosen branch's colour at the very top of every staff page; none for all branches. */
export function BranchStripe() {
  const branch = useSelectedBranch();
  if (!hasBranchColour(branch?.code)) return null;
  return <div aria-hidden="true" className={`no-print h-1 w-full ${branchBg(branch?.code)}`} />;
}
