"use client";

import Image from "next/image";
import fapshi from "../../../public/payments/fapshi.png";
import mtnMomo from "../../../public/payments/mtn-momo.png";
import orangeMoney from "../../../public/payments/orange-money.png";
import { useStore } from "./store-context";

/**
 * Payment acceptance marks. MTN MoMo and Orange Money are the official logos,
 * collected by Fapshi, so they sit in one group with "Powered by Fapshi".
 * All three logos share MTN's banner shape (cropped in public/payments/).
 *
 * Visa and Mastercard are still PLACEHOLDER marks: replace them with the
 * official files from the Flutterwave merchant kit.
 */
export function PaymentMarks({ size = "md", cod = true }: { size?: "sm" | "md"; cod?: boolean }) {
  const { t } = useStore();
  const h = size === "sm" ? "h-7" : "h-8";
  const px = size === "sm" ? 28 : 32;
  const logo = `${h} w-auto rounded-[4px]`;
  const box = `${h} inline-flex items-center rounded-[4px] px-1.5 text-[11px] font-extrabold leading-none tracking-tight`;

  return (
    <ul className="flex flex-wrap items-center gap-x-3 gap-y-2" aria-label="MTN MoMo, Orange Money (powered by Fapshi), Visa, Mastercard">
      <li className="flex flex-wrap items-center gap-1.5">
        <Image src={mtnMomo} alt="MTN MoMo" height={px} className={logo} />
        <Image src={orangeMoney} alt="Orange Money" height={px} className={logo} />
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted">
          {t.poweredBy}
          <Image src={fapshi} alt="Fapshi" height={px} className={logo} />
        </span>
      </li>
      <li className="flex flex-wrap items-center gap-1.5">
        <span className={`${box} border border-line bg-white text-[13px] italic text-[#1a1f71]`}>VISA</span>
        <span className={`${h} inline-flex items-center rounded-[4px] border border-line bg-white px-1.5`} aria-label="Mastercard">
          <svg viewBox="0 0 32 20" className="h-4 w-auto" aria-hidden>
            <circle cx="12" cy="10" r="8" fill="#eb001b" />
            <circle cx="20" cy="10" r="8" fill="#f79e1b" />
            <path d="M16 3.1a8 8 0 0 1 0 13.8 8 8 0 0 1 0-13.8Z" fill="#ff5f00" />
          </svg>
        </span>
        {cod && <span className={`${box} border border-line bg-white font-semibold text-ink-2`}>{t.codShort}</span>}
      </li>
    </ul>
  );
}
