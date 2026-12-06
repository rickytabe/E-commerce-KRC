"use client";

import { startTopLoader } from "@/components/top-loader";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { btnPrimary, btnSecondary, Field, inputCls } from "@/components/admin/ui";
import { authClient } from "@/lib/auth/client";

export function SignInForm() {
  const router = useRouter();
  const forbidden = useSearchParams().get("error") === "forbidden";
  const session = authClient.useSession();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")).trim();
    const password = String(f.get("password"));
    setPending(true);
    setError(null);
    try {
      const res = await authClient.signIn.email({ email, password });
      if (res.error) {
        const msg = res.error.message ?? "";
        setError(
          res.error.status === 401 || /invalid/i.test(msg)
            ? "That email and password don't match. Check them and try again."
            : /banned/i.test(msg)
              ? "This account has been disabled. Contact a super admin."
              : msg || "Something went wrong. Try again.",
        );
        return;
      }
      startTopLoader("/admin");
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Couldn't reach the sign-in service. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  if (forbidden && session.data?.user) {
    return (
      <div className="space-y-4 text-center">
        <h1 className="text-lg font-bold">No dashboard access</h1>
        <p className="text-sm text-ink-2">
          You&apos;re signed in as <strong className="font-semibold text-ink">{session.data.user.email}</strong>, which isn&apos;t a staff account.
          Staff accounts are created by a super admin.
        </p>
        <div className="flex justify-center gap-2">
          <button
            type="button"
            className={btnSecondary}
            onClick={async () => {
              await authClient.signOut();
              router.replace("/admin/sign-in");
              router.refresh();
            }}
          >
            Sign out
          </button>
          <Link href="/" className={btnSecondary}>
            Go to the shop
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div>
        <h1 className="text-lg font-bold">Sign in to KRC Admin</h1>
        <p className="mt-1 text-sm text-ink-2">For Kerosene Republic staff. Accounts are created by a super admin.</p>
      </div>
      <Field label="Email" htmlFor="email">
        <input id="email" name="email" type="email" required autoComplete="email" className={inputCls} />
      </Field>
      <Field label="Password" htmlFor="password">
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className={inputCls}
        />
      </Field>
      {error && (
        <p role="alert" className="rounded-md bg-red-tint px-3 py-2 text-sm text-red">
          {error}
        </p>
      )}
      <button type="submit" disabled={pending} className={`${btnPrimary} w-full`}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
