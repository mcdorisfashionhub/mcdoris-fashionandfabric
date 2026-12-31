import { api, BACKEND_CONNECTED } from "./backend";

// True while the shop has the newsletter switched on (the owner does this in Admin > Newsletter).
// The sign-up form is hidden otherwise. If the answer cannot be loaded the form is still shown.
export async function newsletterOpen(): Promise<boolean> {
  if (!BACKEND_CONNECTED) return true;
  try {
    const s = await api<{ newsletter: { enabled: boolean } }>("/settings/public");
    return s.newsletter.enabled;
  } catch {
    return true;
  }
}

// The backend sends a confirmation email; the person is subscribed once they click the link in it.
export async function subscribe(email: string): Promise<void> {
  await api("/newsletter/subscribe", { method: "POST", body: { email, language: "en", source: "website", website: "" } });
}
