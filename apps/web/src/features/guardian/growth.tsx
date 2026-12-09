// The guardian's growth screen (growth.md): her child's weight, length and head on the WHO curves, with the
// healthy range shaded and no percentile numbers (Karen, 2026-12-09; the doctor may change this later).
import { useMyChildren } from "../../hooks/use-guardian.ts";
import { useLang } from "../../i18n/i18n.ts";
import { GrowthCard } from "../growth/growth-card.tsx";
import { Async, Page } from "./parts.tsx";
import { useSelectedChild } from "./selected-child.ts";

export function GrowthScreen() {
  const { t } = useLang();
  const children = useMyChildren();
  const current = useSelectedChild(children.data?.children);
  return (
    <Page title={t("growth.title")} back="#/home">
      <Async query={children}>{() => (current ? <GrowthCard child={current} mode="parent" /> : null)}</Async>
    </Page>
  );
}
