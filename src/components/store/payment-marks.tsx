/**
 * Payment acceptance marks, drawn in each brand's colours.
 * PLACEHOLDER artwork: replace with the official logo files from the
 * Fapshi (MTN MoMo, Orange Money) and Flutterwave (Visa, Mastercard) merchant kits.
 */
export function PaymentMarks({ size = "md", cod = true }: { size?: "sm" | "md"; cod?: boolean }) {
  const h = size === "sm" ? "h-6" : "h-7";
  const box = `${h} inline-flex items-center rounded-[4px] px-1.5 text-[11px] font-extrabold leading-none tracking-tight`;
  return (
    <ul className="flex flex-wrap items-center gap-1.5" aria-label="MTN MoMo, Orange Money, Visa, Mastercard">
      <li className={`${box} bg-[#ffcc00] text-[#111318]`}>MTN MoMo</li>
      <li className={`${box} bg-[#ff7900] text-[#111318]`}>Orange Money</li>
      <li className={`${box} border border-line bg-white text-[13px] italic text-[#1a1f71]`}>VISA</li>
      <li className={`${h} inline-flex items-center rounded-[4px] border border-line bg-white px-1.5`} aria-label="Mastercard">
        <svg viewBox="0 0 32 20" className="h-4 w-auto" aria-hidden>
          <circle cx="12" cy="10" r="8" fill="#eb001b" />
          <circle cx="20" cy="10" r="8" fill="#f79e1b" />
          <path d="M16 3.1a8 8 0 0 1 0 13.8 8 8 0 0 1 0-13.8Z" fill="#ff5f00" />
        </svg>
      </li>
      {cod && <li className={`${box} border border-line bg-white font-semibold text-ink-2`}>Cash on delivery</li>}
    </ul>
  );
}
