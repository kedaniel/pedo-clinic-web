// Every kit component in every state, in the current theme and language direction (#/catalogue, no sign-in).
// Check both themes and both languages after any kit change. Also shows whether the API answers.
import { Avatar, HeroScene, Sticker, Wave } from "../design/art.tsx";
import { Button, ButtonLink } from "../design/button.tsx";
import { Callout, Card, Pill, Skeleton } from "../design/card.tsx";
import { Field } from "../design/field.tsx";
import { BottomNav } from "../design/nav.tsx";
import { ThemeToggle } from "../design/theme-toggle.tsx";
import { useHealth } from "../hooks/use-health.ts";

const SWATCHES = [
  ["bg", "bg-bg"],
  ["surface", "bg-surface"],
  ["surface-sunken", "bg-surface-sunken"],
  ["primary", "bg-primary"],
  ["butter", "bg-butter"],
  ["peach", "bg-peach"],
  ["mint", "bg-mint"],
  ["sky", "bg-sky"],
  ["attention", "bg-attention"],
  ["sticker", "bg-sticker"],
  ["danger (staff only)", "bg-danger"],
] as const;

const TONES = ["butter", "peach", "mint", "sky", "sunken", "surface"] as const;

function Server() {
  const health = useHealth();
  let status = "Checking the server…";
  if (health.isSuccess) status = `Server is up (${new Date(health.data.time).toLocaleTimeString()}).`;
  if (health.isError) status = `Server not reachable: ${health.error.message}`;
  return (
    <Card title="Server">
      <p role="status">{status}</p>
    </Card>
  );
}

function Swatches() {
  return (
    <Card title="Colours">
      <ul className="grid grid-cols-2 gap-2">
        {SWATCHES.map(([name, cls]) => (
          <li key={name} className="flex items-center gap-2">
            <span className={`inline-block h-8 w-8 rounded-control border border-border ${cls}`} />
            <span className="text-text-muted">{name}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Buttons() {
  return (
    <Card title="Buttons">
      <div className="flex flex-wrap gap-2">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="quiet">Quiet</Button>
        <Button variant="danger">Danger (staff)</Button>
        <Button pending pendingLabel="Saving…">
          Save
        </Button>
        <Button disabled>Disabled</Button>
        <ButtonLink href="#/catalogue" wide>
          Link as button
        </ButtonLink>
        <ThemeToggle light="Light" dark="Dark" />
      </div>
    </Card>
  );
}

function Surfaces() {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        {TONES.map((tone) => (
          <Card key={tone} tone={tone} title={tone}>
            <p>Body text on {tone}.</p>
            <Pill>Pill</Pill>
          </Card>
        ))}
      </div>
      <Callout icon="⚠">Ali is allergic to penicillin. Always tell the doctor or pharmacist.</Callout>
      <Card title="Fields">
        <div className="grid gap-3">
          <Field label="Mobile number" hint="Like 0100 123 4567" />
          <Field label="Password" type="password" error="That mobile number or password doesn't match." />
        </div>
      </Card>
      <Card title="Loading">
        <Skeleton lines={2} />
      </Card>
    </>
  );
}

function Art() {
  return (
    <Card title="Avatars and stickers">
      <div className="flex flex-wrap gap-2">
        <Avatar kind="bunny" colour="mint" />
        <Avatar kind="lion" colour="sun" />
        <Avatar kind="bear" colour="sky" />
        <Avatar kind="giraffe" colour="peach" />
      </div>
      <Wave />
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 8 }, (_, i) => (
          <Sticker key={i} index={i} state="done" />
        ))}
        <Sticker index={2} state="next" />
        <Sticker index={3} state="later" />
      </div>
      <div className="mt-3 overflow-hidden rounded-card bg-butter">
        <HeroScene className="h-24 w-full" />
      </div>
    </Card>
  );
}

const NAV = (["home", "vaccines", "visits", "guide", "me"] as const).map((icon, i) => ({
  href: "#/catalogue",
  label: icon,
  icon,
  active: i === 0,
}));

export function CataloguePage() {
  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-black">Catalogue</h1>
      <Server />
      <Buttons />
      <Swatches />
      <Surfaces />
      <Art />
      <BottomNav label="Example" items={NAV} />
    </div>
  );
}
