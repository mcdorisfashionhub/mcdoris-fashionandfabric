import { PREVIEW, call } from "./admin";
import { api, apiBase, ApiError } from "./backend";

// Admin side of the newsletter. Without a backend (preview mode) it works on sample data
// and on the browser's own storage so the screens can still be tried out.

const KEY = "mcdoris-newsletter-campaigns";
const PREVIEW_SUBSCRIBERS = 128;

export type Campaign = {
  id: string;
  subject: string;
  sentAt: string;
  recipients: number;
  /** "sending", "sent" or "cancelled". Missing in preview mode. */
  status?: string;
};

type ApiCampaign = {
  id: string;
  subject: { en: string };
  status: string;
  sent: number;
  skipped: number;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
};

export type NewsletterSettings = {
  enabled: boolean;
  confirmedByClient: boolean;
  welcomeCouponEnabled: boolean;
  welcomePercent: number;
  welcomeMinSubtotalCents: number;
  welcomeValidDays: number;
};

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readSaved(): Campaign[] {
  try {
    const saved = localStorage.getItem(KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

const toCampaign = (c: ApiCampaign, recipients?: number): Campaign => ({
  id: c.id,
  subject: c.subject.en,
  sentAt: c.finishedAt ?? c.startedAt ?? c.createdAt,
  recipients: recipients ?? c.sent,
  status: c.status,
});

/* ---------- Switch the newsletter on or off ---------- */

// The sign-up form on the website only shows, and newsletters can only be sent, while this is on.
export async function getNewsletterEnabled(): Promise<boolean> {
  if (PREVIEW) return true;
  return call(async () => (await api<{ newsletter: NewsletterSettings }>("/admin/settings")).newsletter.enabled);
}

export async function setNewsletterEnabled(enabled: boolean): Promise<void> {
  if (PREVIEW) return;
  await call(async () => {
    const current = (await api<{ newsletter: NewsletterSettings }>("/admin/settings")).newsletter;
    // Switching it on also records that the shop has agreed to it.
    const newsletter = { ...current, enabled, confirmedByClient: enabled ? true : current.confirmedByClient };
    await api("/admin/settings", { method: "PATCH", body: { newsletter } });
  });
}

/* ---------- Subscribers ---------- */

export async function getSubscriberCount(): Promise<number> {
  if (PREVIEW) return PREVIEW_SUBSCRIBERS;
  return call(async () => {
    const data = await api<{ counts: { confirmed: number } }>("/admin/subscribers", { query: { limit: 1 } });
    return Number(data.counts?.confirmed) || 0;
  });
}

// Downloads everyone who has confirmed, as a spreadsheet file.
export async function downloadSubscribers() {
  let blob: Blob;

  if (PREVIEW) {
    const rows = ["email", "example1@mail.com", "example2@mail.com"];
    blob = new Blob([rows.join("\n")], { type: "text/csv" });
  } else {
    const res = await fetch(`${apiBase()}/admin/subscribers?format=csv&status=confirmed`, {
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) throw new Error("Your admin session has ended. Please sign in again.");
      throw new Error("Could not download the list.");
    }
    blob = await res.blob();
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "newsletter-subscribers.csv";
  link.click();
  URL.revokeObjectURL(url);
}

/* ---------- Newsletters ---------- */

// Newsletters that have been sent (or are being sent). Unsent drafts are left out.
export async function getCampaigns(): Promise<Campaign[]> {
  if (PREVIEW) return readSaved();
  return call(async () => {
    const data = await api<{ campaigns: ApiCampaign[] }>("/admin/campaigns");
    return data.campaigns.filter((c) => c.status !== "draft").map((c) => toCampaign(c));
  });
}

async function createDraft(subject: string, body: string): Promise<string> {
  const data = await api<{ campaign: ApiCampaign }>("/admin/campaigns", {
    method: "POST",
    body: { subject: { en: subject }, body: { en: body } },
  });
  return data.campaign.id;
}

async function dropDraft(id: string) {
  try {
    await api(`/admin/campaigns/${id}`, { method: "DELETE" });
  } catch {
    // A leftover draft is harmless and never shown in the list.
  }
}

// Sends one copy of the newsletter to the given address. Nobody else gets it.
export async function sendTest(subject: string, body: string, to: string) {
  if (PREVIEW) {
    await wait(600);
    return;
  }
  await call(async () => {
    const id = await createDraft(subject, body);
    try {
      await api(`/admin/campaigns/${id}/test`, { method: "POST", body: { email: to, language: "en" } });
    } catch (e) {
      if (e instanceof ApiError && e.status === 502) throw new Error("The test email could not be sent. Check the email settings.");
      throw e;
    } finally {
      await dropDraft(id);
    }
  });
}

// Starts sending to everyone who confirmed. Large lists go out in small batches over a little while.
export async function sendCampaign(subject: string, body: string): Promise<Campaign> {
  if (PREVIEW) {
    await wait(900);
    const campaign: Campaign = {
      id: crypto.randomUUID(),
      subject,
      sentAt: new Date().toISOString(),
      recipients: PREVIEW_SUBSCRIBERS,
    };
    localStorage.setItem(KEY, JSON.stringify([campaign, ...readSaved()]));
    return campaign;
  }

  return call(async () => {
    const id = await createDraft(subject, body);
    try {
      const data = await api<{ campaign: ApiCampaign; audience: number }>(`/admin/campaigns/${id}/send`, { method: "POST" });
      return toCampaign(data.campaign, data.audience);
    } catch (e) {
      await dropDraft(id);
      if (e instanceof ApiError && e.code === "NEWSLETTER_OFF") {
        throw new Error("The newsletter is switched off. Switch it on at the top of this page first.");
      }
      throw e;
    }
  });
}
