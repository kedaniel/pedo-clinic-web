// Reminder settings (plan A5): email opt-in and this browser's push subscription.
import { reminderSettingsSchema, type ReminderSettings } from "@pedo/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiGet, apiSend } from "../api/client.ts";
import { queryKeys } from "./query-keys.ts";

export function useReminderSettings() {
  return useQuery({ queryKey: queryKeys.reminders(), queryFn: () => apiGet(reminderSettingsSchema, "/me/reminders") });
}

export function useSetEmailReminders() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { email: string | null; enabled: boolean }) =>
      apiSend(reminderSettingsSchema, "PUT", "/me/reminders/email", input),
    onSuccess: (settings: ReminderSettings) => client.setQueryData(queryKeys.reminders(), settings),
  });
}

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const base64 = (base64url + "=".repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

/** True when this browser can take push reminders at all (iPhone: only once added to the Home Screen). */
export function pushSupported(): boolean {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

async function registration(): Promise<ServiceWorkerRegistration> {
  await navigator.serviceWorker.register("/sw.js");
  return navigator.serviceWorker.ready;
}

/** Whether this browser is subscribed now. */
export function usePushState() {
  return useQuery({
    queryKey: queryKeys.pushState(),
    queryFn: async () =>
      pushSupported() ? Boolean(await (await registration()).pushManager.getSubscription()) : false,
  });
}

/** Turns push on (asks the browser's permission) or off for this browser. */
export function useTogglePush(pushKey: string | null) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (on: boolean) => {
      const reg = await registration();
      const existing = await reg.pushManager.getSubscription();
      if (!on) {
        if (existing) {
          await apiSend(z.undefined(), "DELETE", "/me/push-subscriptions", { endpoint: existing.endpoint });
          await existing.unsubscribe();
        }
        return;
      }
      if (!pushKey) throw new Error("Push is not set up.");
      if ((await Notification.requestPermission()) !== "granted") throw new Error("PERMISSION_DENIED");
      const sub =
        existing ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(pushKey) }));
      await apiSend(z.undefined(), "POST", "/me/push-subscriptions", sub.toJSON());
    },
    onSettled: () => client.invalidateQueries({ queryKey: queryKeys.pushState() }),
  });
}
