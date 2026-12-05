import { Button } from "../design/button.tsx";
import { Card } from "../design/card.tsx";

const SWATCHES = ["bg", "surface", "surface-sunken", "primary", "danger", "success"] as const;
const SWATCH_CLASS: Record<(typeof SWATCHES)[number], string> = {
  bg: "bg-bg",
  surface: "bg-surface",
  "surface-sunken": "bg-surface-sunken",
  primary: "bg-primary",
  danger: "bg-danger",
  success: "bg-success",
};

/** Every kit component in every state, in the current theme. Check both themes after any kit change. */
export function CataloguePage() {
  return (
    <div className="grid gap-4 md:gap-6">
      <Card title="Buttons">
        <div className="flex flex-wrap gap-2">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="danger">Danger</Button>
          <Button pending>Saving</Button>
          <Button disabled>Disabled</Button>
        </div>
      </Card>
      <Card title="Colours">
        <ul className="grid grid-cols-2 gap-2 md:grid-cols-3">
          {SWATCHES.map((name) => (
            <li key={name} className="flex items-center gap-2">
              <span className={`inline-block h-8 w-8 rounded-control border border-border ${SWATCH_CLASS[name]}`} />
              <span className="text-text-muted">{name}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
