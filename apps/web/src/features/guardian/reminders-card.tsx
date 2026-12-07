// Reminder channels on the Me screen (plan A5): push on this browser and email. Both are opt-in
// (vaccinations.md 7); a channel the server is not set up for says so instead of failing.
import type { ReminderSettings } from "@pedo/shared";
import { useState, type FormEvent } from "react";
import { Button } from "../../design/button.tsx";
import { Callout, Card } from "../../design/card.tsx";
import { Field } from "../../design/field.tsx";
import { errorCodeOf } from "../../hooks/errors.ts";
import {
  pushSupported,
  usePushState,
  useReminderSettings,
  useSetEmailReminders,
  useTogglePush,
} from "../../hooks/use-reminders.ts";
import { useLang, type T } from "../../i18n/i18n.ts";
import { Async } from "./parts.tsx";

function PushRow({ settings, t }: { settings: ReminderSettings; t: T }) {
  const state = usePushState();
  const toggle = useTogglePush(settings.pushKey);
  if (!settings.pushKey) return <p className="text-text-muted">{t("reminders.unavailable")}</p>;
  if (!pushSupported()) return <p className="text-text-muted">{t("reminders.unsupported")}</p>;
  const on = state.data === true;
  const denied = toggle.isError && toggle.error.message === "PERMISSION_DENIED";
  return (
    <div className="grid gap-2">
      {on ? <p className="font-bold">{t("reminders.isOn")}</p> : null}
      <Button
        variant={on ? "secondary" : "primary"}
        pending={toggle.isPending || state.isPending}
        pendingLabel={t("common.loading")}
        onClick={() => toggle.mutate(!on)}
      >
        {t(on ? "reminders.turnOff" : "reminders.turnOn")}
      </Button>
      {toggle.isError ? <Callout>{t(denied ? "reminders.denied" : "common.error")}</Callout> : null}
    </div>
  );
}

function EmailForm({ settings, t }: { settings: ReminderSettings; t: T }) {
  const save = useSetEmailReminders();
  const [email, setEmail] = useState(settings.email ?? "");
  const [enabled, setEnabled] = useState(settings.emailReminders);
  if (!settings.emailAvailable) return <p className="text-text-muted">{t("reminders.unavailable")}</p>;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate({ email: email.trim() || null, enabled });
  };
  const failure = save.isError
    ? t(errorCodeOf(save.error) === "CONFLICT" ? "reminders.emailTaken" : "common.error")
    : null;
  return (
    <form onSubmit={submit} className="grid gap-3">
      <Field
        label={t("reminders.emailLabel")}
        type="email"
        dir="ltr"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={failure}
      />
      <label className="flex min-h-12 items-center gap-3 font-bold">
        <input
          type="checkbox"
          className="h-6 w-6 accent-primary"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
        />
        {t("reminders.emailOn")}
      </label>
      <Button type="submit" variant="secondary" pending={save.isPending} pendingLabel={t("common.loading")}>
        {t("common.save")}
      </Button>
      {save.isSuccess ? <p role="status">{t("reminders.saved")}</p> : null}
    </form>
  );
}

export function RemindersCard() {
  const { t } = useLang();
  const settings = useReminderSettings();
  return (
    <Card title={t("reminders.title")} tone="sky">
      <p className="mb-4">{t("reminders.intro")}</p>
      <Async query={settings}>
        {(s) => (
          <div className="grid gap-5">
            <section className="grid gap-2">
              <h3 className="font-extrabold">{t("reminders.push")}</h3>
              <PushRow settings={s} t={t} />
            </section>
            <section className="grid gap-2">
              <h3 className="font-extrabold">{t("reminders.email")}</h3>
              <EmailForm settings={s} t={t} />
            </section>
          </div>
        )}
      </Async>
    </Card>
  );
}
