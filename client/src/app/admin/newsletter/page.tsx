"use client";

import { useEffect, useState } from "react";
import {
  downloadSubscribers,
  getCampaigns,
  getNewsletterEnabled,
  getSubscriberCount,
  sendCampaign,
  sendTest,
  setNewsletterEnabled,
  type Campaign,
} from "../../lib/adminNewsletter";

const inputClass = "mt-1 w-full rounded-lg border border-line px-4 py-3";

export default function NewsletterAdmin() {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [testEmail, setTestEmail] = useState("");

  const [count, setCount] = useState<number | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [busy, setBusy] = useState<"" | "test" | "send" | "download" | "switch">("");
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    getSubscriberCount().then(setCount).catch(() => setCount(null));
    getCampaigns().then(setCampaigns).catch(() => setCampaigns([]));
    getNewsletterEnabled().then(setEnabled).catch(() => setEnabled(null));
  }, []);

  async function onSwitch() {
    if (enabled === null) return;
    setBusy("switch");
    setError("");
    setNotice("");
    try {
      await setNewsletterEnabled(!enabled);
      setEnabled(!enabled);
      setNotice(!enabled ? "The newsletter is on. The sign-up form now shows on the website." : "The newsletter is off. The sign-up form is hidden.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not change the setting.");
    } finally {
      setBusy("");
    }
  }

  function problem(): string {
    if (subject.trim().length < 3) return "Write a subject (at least 3 letters).";
    if (subject.length > 120) return "The subject is too long (120 characters at most).";
    if (body.trim().length < 20) return "The message is too short (at least 20 letters).";
    if (body.length > 5000) return "The message is too long (5000 characters at most).";
    return "";
  }

  function change(setter: (v: string) => void, value: string) {
    setter(value);
    setConfirming(false);
    setNotice("");
  }

  async function onTest() {
    setError("");
    setNotice("");
    const issue = problem();
    if (issue) return setError(issue);
    if (!/^\S+@\S+\.\S+$/.test(testEmail.trim())) {
      return setError("Enter a valid email address to send the test to.");
    }

    setBusy("test");
    try {
      await sendTest(subject.trim(), body.trim(), testEmail.trim());
      setNotice(`Test email sent to ${testEmail.trim()}. Check your inbox (and spam).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send the test.");
    } finally {
      setBusy("");
    }
  }

  function onAskToSend() {
    setError("");
    setNotice("");
    const issue = problem();
    if (issue) return setError(issue);
    setConfirming(true);
  }

  async function onSend() {
    setBusy("send");
    setError("");
    try {
      const campaign = await sendCampaign(subject.trim(), body.trim());
      setCampaigns((list) => [campaign, ...list]);
      setNotice(`Sending to ${campaign.recipients} subscribers. Large lists go out in small batches over a little while.`);
      setSubject("");
      setBody("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send the newsletter.");
    } finally {
      setBusy("");
      setConfirming(false);
    }
  }

  async function onDownload() {
    setBusy("download");
    setError("");
    try {
      await downloadSubscribers();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not download the list.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="max-w-2xl">
      <p className="font-heading text-2xl text-black">Newsletter</p>
      <p className="mt-1 text-sm text-muted">
        Write an email and send it to everyone who subscribed on the website.
      </p>

      {/* On / off */}
      {enabled !== null && (
        <div className="mt-6 flex items-center justify-between gap-4 rounded-lg border border-line p-4">
          <div>
            <p className="text-sm font-semibold">Newsletter is {enabled ? "on" : "off"}</p>
            <p className="mt-1 text-xs text-muted">
              {enabled
                ? "Visitors can sign up on the website and you can send newsletters."
                : "The sign-up form is hidden and nothing can be sent."}
            </p>
          </div>
          <button
            type="button"
            onClick={onSwitch}
            disabled={busy !== ""}
            className="shrink-0 rounded-lg border border-brand px-4 py-2 text-sm text-brand disabled:opacity-60"
          >
            {busy === "switch" ? "Saving..." : enabled ? "Switch off" : "Switch on"}
          </button>
        </div>
      )}

      {/* Subscribers */}
      <div className="mt-6 flex items-center justify-between rounded-lg border border-line p-4">
        <div>
          <p className="text-sm text-muted">Subscribers</p>
          <p className="text-2xl font-semibold">{count ?? "..."}</p>
        </div>
        <button
          type="button"
          onClick={onDownload}
          disabled={busy !== ""}
          className="rounded-lg border border-brand px-4 py-2 text-sm text-brand disabled:opacity-60"
        >
          {busy === "download" ? "Preparing..." : "Download list"}
        </button>
      </div>

      {/* Write */}
      <div className="mt-8">
        <label htmlFor="subject" className="block text-sm font-semibold">
          Subject
        </label>
        <input
          id="subject"
          value={subject}
          maxLength={120}
          onChange={(e) => change(setSubject, e.target.value)}
          placeholder="e.g. New fabrics have arrived"
          className={inputClass}
        />

        <label htmlFor="body" className="mt-5 block text-sm font-semibold">
          Message
        </label>
        <textarea
          id="body"
          rows={10}
          value={body}
          maxLength={5000}
          onChange={(e) => change(setBody, e.target.value)}
          className={inputClass}
        />
        <p className="mt-1 text-xs text-muted">
          Plain text. Leave an empty line between paragraphs. The unsubscribe
          link and the shop address are added automatically.
        </p>
      </div>

      {/* Preview */}
      {(subject || body) && (
        <div className="mt-6 rounded-lg bg-gray-50 p-4 text-sm">
          <p className="text-xs uppercase text-muted">Preview</p>
          <p className="mt-2 font-semibold">{subject || "(no subject)"}</p>
          <p className="mt-3 whitespace-pre-line leading-6 text-gray-700">{body}</p>
        </div>
      )}

      {/* Test */}
      <div className="mt-8 rounded-lg border border-line p-4">
        <p className="text-sm font-semibold">Send yourself a test first</p>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            type="email"
            aria-label="Email to send the test to"
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            placeholder="your@email.com"
            className="w-full rounded-lg border border-line px-4 py-3"
          />
          <button
            type="button"
            onClick={onTest}
            disabled={busy !== ""}
            className="rounded-lg border border-brand px-5 py-3 text-sm font-semibold text-brand disabled:opacity-60"
          >
            {busy === "test" ? "Sending..." : "Send test"}
          </button>
        </div>
      </div>

      {error && <p className="mt-6 text-sm text-red-600">{error}</p>}
      {notice && <p className="mt-6 text-sm text-green-600">{notice}</p>}

      {/* Send */}
      <div className="mt-6">
        {!confirming ? (
          <button
            type="button"
            onClick={onAskToSend}
            disabled={busy !== ""}
            className="rounded-lg bg-brand px-6 py-3 font-semibold text-white disabled:opacity-60"
          >
            Send to everyone
          </button>
        ) : (
          <div className="rounded-lg border border-red-300 p-4">
            <p className="text-sm font-semibold">
              Send this to {count ?? "all"} subscribers? This cannot be undone.
            </p>
            <div className="mt-3 flex gap-3">
              <button
                type="button"
                onClick={onSend}
                disabled={busy === "send"}
                className="rounded-lg bg-red-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                {busy === "send" ? "Sending..." : "Yes, send it"}
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                disabled={busy === "send"}
                className="rounded-lg border border-line px-5 py-2 text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* History */}
      <div className="mt-10">
        <p className="font-heading text-xl text-black">Sent newsletters</p>
        {campaigns.length === 0 && (
          <p className="mt-3 text-sm text-muted">Nothing sent yet.</p>
        )}
        <ul className="mt-3">
          {campaigns.map((c) => (
            <li
              key={c.id}
              className="flex items-center justify-between gap-4 border-b border-line py-3 text-sm"
            >
              <span className="font-semibold">{c.subject}</span>
              <span className="shrink-0 text-muted">
                {new Date(c.sentAt).toLocaleDateString()} · {c.recipients} people
                {c.status === "sending" ? " · sending..." : c.status === "cancelled" ? " · cancelled" : ""}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}