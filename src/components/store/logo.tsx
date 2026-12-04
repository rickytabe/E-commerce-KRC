import Image from "next/image";
import Link from "next/link";

/** KRC mark (head with globe) plus the wordmark set in type. */
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2 rounded-md" aria-label="Kerosene Republic, home">
      <Image
        src="/brand/krc-mark.png"
        alt=""
        width={290}
        height={416}
        priority
        className={compact ? "h-9 w-auto" : "h-11 w-auto"}
      />
      <span className="flex flex-col leading-none">
        <span className={`font-extrabold tracking-tight text-ink ${compact ? "text-[15px]" : "text-[17px]"}`}>
          KEROSENE
        </span>
        <span className={`font-extrabold tracking-tight text-ink ${compact ? "text-[15px]" : "text-[17px]"}`}>
          REPUBLIC
        </span>
        <span className="mt-0.5 text-[9px] font-semibold tracking-[0.22em] text-muted">CO-LIMITED</span>
      </span>
    </Link>
  );
}
