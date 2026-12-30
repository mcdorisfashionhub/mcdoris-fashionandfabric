const API = process.env.NEXT_PUBLIC_API_URL;
const KEY = "mcdoris-newsletter-campaigns";
const PREVIEW_SUBSCRIBERS = 128;

export type Campaign = {
  id: string;
  subject: string;
  sentAt: string;
  recipients: number;
};

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function request(path: string, options: RequestInit = {}) {
  const res = await fetch(`${API}${path}`, {
    ...options,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });

  if (!res.ok) {
    let message = "Something went wrong. Please try again.";
    try {
      const data = await res.json();
      if (data.message) message = data.message;
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  return res;
}

function readSaved(): Campaign[] {
  try {
    const saved = localStorage.getItem(KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

export async function getSubscriberCount(): Promise<number> {
  if (!API) return PREVIEW_SUBSCRIBERS;
  const res = await request("/admin/newsletter/subscribers/count");
  const data = await res.json();
  return Number(data.count) || 0;
}

export async function getCampaigns(): Promise<Campaign[]> {
  if (!API) return readSaved();
  const res = await request("/admin/newsletter/campaigns");
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

export async function sendTest(subject: string, body: string, to: string) {
  if (!API) {
    await wait(600);
    return;
  }
  await request("/admin/newsletter/test", {
    method: "POST",
    body: JSON.stringify({ subject, body, to }),
  });
}

export async function sendCampaign(subject: string, body: string): Promise<Campaign> {
  // A unique id for this click. If the request is sent twice by accident,
  // the backend can see the same id and send only once.
  const requestId = crypto.randomUUID();

  if (!API) {
    await wait(900);
    const campaign: Campaign = {
      id: requestId,
      subject,
      sentAt: new Date().toISOString(),
      recipients: PREVIEW_SUBSCRIBERS,
    };
    localStorage.setItem(KEY, JSON.stringify([campaign, ...readSaved()]));
    return campaign;
  }

  const res = await request("/admin/newsletter/send", {
    method: "POST",
    body: JSON.stringify({ subject, body, requestId }),
  });
  const data = await res.json();
  return {
    id: String(data.id ?? requestId),
    subject,
    sentAt: String(data.sentAt ?? new Date().toISOString()),
    recipients: Number(data.recipients) || 0,
  };
}

export async function downloadSubscribers() {
  let blob: Blob;

  if (!API) {
    const rows = ["email", "example1@mail.com", "example2@mail.com"];
    blob = new Blob([rows.join("\n")], { type: "text/csv" });
  } else {
    const res = await request("/admin/newsletter/subscribers/export");
    blob = await res.blob();
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "newsletter-subscribers.csv";
  link.click();
  URL.revokeObjectURL(url);
}