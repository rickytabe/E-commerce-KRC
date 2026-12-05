"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { btnPrimary, btnSecondary, Field, inputCls } from "@/components/admin/ui";
import { authClient } from "@/lib/auth/client";

export function SignInForm() {
  const router = useRouter();
  const forbidden = useSearchParams().get("error") === "forbidden";
  const session = authClient.useSession();
  const [mode, setMode] = useState<"in" | "up">("in");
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
      const res =
        mode === "in"
          ? await authClient.signIn.email({ email, password })
          : await authClient.signUp.email({ email, password, name: String(f.get("name")).trim() || email });
      if (res.error) {
        const msg = res.error.message ?? "";
        setError(
          res.error.status === 401 || /invalid/i.test(msg)
            ? "That email and password don't match. Check them and try again."
            : /exist/i.test(msg)
              ? "An account with this email already exists. Sign in instead."
              : msg || "Something went wrong. Try again.",
        );
        return;
      }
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
        <h1 className="text-lg font-bold">No admin access yet</h1>
        <p className="text-sm text-ink-2">
          You're signed in as <strong className="font-semibold text-ink">{session.data.user.email}</strong>, but this account isn't an
          admin. Ask the shop owner to grant access, then sign in again.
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
        <h1 className="text-lg font-bold">{mode === "in" ? "Sign in to KRC Admin" : "Create your account"}</h1>
        <p className="mt-1 text-sm text-ink-2">
          {mode === "in" ? "For Kerosene Republic staff." : "Admin access is granted separately by the shop owner."}
        </p>
      </div>
      {mode === "up" && (
        <Field label="Your name" htmlFor="name">
          <input id="name" name="name" autoComplete="name" className={inputCls} />
        </Field>
      )}
      <Field label="Email" htmlFor="email">
        <input id="email" name="email" type="email" required autoComplete="email" className={inputCls} />
      </Field>
      <Field label="Password" htmlFor="password" hint={mode === "up" ? "At least 8 characters." : undefined}>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete={mode === "in" ? "current-password" : "new-password"}
          className={inputCls}
        />
      </Field>
      {error && (
        <p role="alert" className="rounded-md bg-[#fbe9e7] px-3 py-2 text-sm text-red">
          {error}
        </p>
      )}
      <button type="submit" disabled={pending} className={`${btnPrimary} w-full`}>
        {pending ? "Please wait…" : mode === "in" ? "Sign in" : "Create account"}
      </button>
      <p className="text-center text-sm text-ink-2">
        {mode === "in" ? "First time here? " : "Already have an account? "}
        <button
          type="button"
          className="font-semibold text-blue hover:underline"
          onClick={() => {
            setMode(mode === "in" ? "up" : "in");
            setError(null);
          }}
        >
          {mode === "in" ? "Create an account" : "Sign in"}
        </button>
      </p>
    </form>
  );
}
