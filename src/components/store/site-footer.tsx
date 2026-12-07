"use client";

import Link from "next/link";
import { useState } from "react";
import { CreditCard, ShieldCheck, Smartphone, Truck } from "lucide-react";
import { Logo } from "./logo";
import { PaymentMarks } from "./payment-marks";
import { trackEvent } from "@/lib/analytics";
import { whatsappHref } from "@/lib/contact";
import { useStore } from "./store-context";

export function SiteFooter() {
  const { t } = useStore();
  const [done, setDone] = useState(false);
  const icons = [Truck, Smartphone, ShieldCheck, CreditCard];

  return (
    <footer className="mt-12 bg-white">
      <div className="border-y border-line">
        <ul className="mx-auto grid max-w-[1440px] grid-cols-2 gap-4 px-4 py-5 lg:grid-cols-4 lg:px-6">
          {t.values.map((v, i) => {
            const Icon = icons[i];
            return (
              <li key={v.title} className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-green-tint text-green">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="leading-tight">
                  <span className="block text-sm font-bold">{v.title}</span>
                  <span className="text-xs text-muted">{v.body}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mx-auto grid max-w-[1440px] gap-10 px-4 py-10 md:grid-cols-[1.4fr_repeat(3,1fr)] lg:px-6">
        <div className="space-y-4">
          <Logo compact />
          <p className="max-w-xs text-sm text-ink-2">{t.footerAbout}</p>
          <form
            className="max-w-sm space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              setDone(true);
              trackEvent("newsletter_signup");
            }}
          >
            <label htmlFor="newsletter" className="block text-sm font-semibold">
              {t.newsletter}
            </label>
            {done ? (
              <p className="text-sm font-semibold text-green" role="status">
                {t.subscribed}
              </p>
            ) : (
              <div className="flex gap-2">
                <input
                  id="newsletter"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  enterKeyHint="send"
                  required
                  placeholder={t.newsletterPh}
                  className="h-10 min-w-0 flex-1 rounded-lg border border-line px-3 text-sm focus:border-green focus:outline-none"
                />
                <button type="submit" className="h-10 rounded-lg bg-ink px-4 text-sm font-semibold text-white hover:bg-ink-2">
                  {t.subscribe}
                </button>
              </div>
            )}
          </form>
          <div className="flex items-center gap-3 pt-1">
            <span className="text-sm font-semibold">{t.follow}</span>
            <a href="#" aria-label="Facebook" className="grid size-9 place-items-center rounded-full bg-surface hover:bg-line">
              <svg viewBox="0 0 24 24" className="size-[18px]" fill="currentColor" aria-hidden>
                <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4a20 20 0 0 0-2.2-.1c-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.6V21h2.9Z" />
              </svg>
            </a>
            <a href="#" aria-label="Instagram" className="grid size-9 place-items-center rounded-full bg-surface hover:bg-line">
              <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
                <circle cx="12" cy="12" r="3.8" />
                <circle cx="17.3" cy="6.7" r="0.9" fill="currentColor" stroke="none" />
              </svg>
            </a>
            <a href={whatsappHref() ?? "#"} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="grid size-9 place-items-center rounded-full bg-surface hover:bg-line">
              <svg viewBox="0 0 24 24" className="size-[18px]" fill="currentColor" aria-hidden>
                <path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Zm0 16.4a7.4 7.4 0 0 1-3.8-1l-.3-.2-2.7.7.7-2.6-.2-.3A7.4 7.4 0 1 1 12 19.4Zm4-5.5c-.2-.1-1.3-.7-1.5-.7-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a6 6 0 0 1-3-2.6c-.2-.4.2-.4.6-1.2.1-.1 0-.3 0-.4l-.7-1.6c-.2-.4-.4-.4-.5-.4h-.4a.8.8 0 0 0-.6.3 2.5 2.5 0 0 0-.8 1.9 4.4 4.4 0 0 0 .9 2.3 10 10 0 0 0 3.9 3.4c1.4.6 2 .7 2.7.6.4-.1 1.3-.5 1.5-1.1.2-.5.2-1 .1-1.1l-.5-.2Z" />
              </svg>
            </a>
          </div>
        </div>
        {t.footerCols.map((col, ci) => (
          <div key={col.title}>
            <h2 className="mb-3 text-sm font-bold">{col.title}</h2>
            <ul className="space-y-2">
              {col.links.map((l, li) => (
                <li key={l}>
                  <Link href={ci === 1 && li === 0 ? "/track" : "/products"} className="text-sm text-ink-2 hover:text-blue hover:underline">
                    {l}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-3 border-t border-line px-4 py-4 lg:px-6">
        <span className="text-sm font-semibold">{t.securePay}</span>
        <PaymentMarks size="sm" />
      </div>

      <div className="bg-ink text-white/70">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 py-4 text-xs sm:flex-row sm:items-center sm:justify-between lg:px-6">
          <p>© Kerosene Republic Company Ltd</p>
          <p>{t.demo}</p>
        </div>
      </div>
    </footer>
  );
}
