"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth/client";
import { useToast } from "./feedback";
import { btnPrimary, Field, inputCls } from "./ui";

export function ChangePasswordForm() {
  const toast = useToast();
  const [pending, setPending] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const currentPassword = String(f.get("current"));
    const newPassword = String(f.get("next"));
    if (newPassword.length < 8) return setMsg({ tone: "error", text: "The new password needs at least 8 characters." });
    if (newPassword !== String(f.get("confirm"))) return setMsg({ tone: "error", text: "The two new passwords don't match." });
    setPending(true);
    setMsg(null);
    try {
      const res = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true });
      if (res.error) {
        setMsg({ tone: "error", text: /invalid|incorrect/i.test(res.error.message ?? "") ? "Your current password is wrong." : res.error.message || "Couldn't change the password." });
        return;
      }
      form.reset();
      setMsg(null);
      toast("Password changed. Other devices have been signed out.");
    } catch {
      setMsg({ tone: "error", text: "Couldn't reach the sign-in service. Try again." });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 p-4" noValidate>
      <Field label="Current password" htmlFor="current">
        <input id="current" name="current" type="password" autoComplete="current-password" className={inputCls} />
      </Field>
      <Field label="New password" htmlFor="next" hint="At least 8 characters.">
        <input id="next" name="next" type="password" autoComplete="new-password" className={inputCls} />
      </Field>
      <Field label="Repeat the new password" htmlFor="confirm">
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" className={inputCls} />
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={pending} className={btnPrimary}>
          {pending ? "Saving…" : "Change password"}
        </button>
        {msg && (
          <p role={msg.tone === "error" ? "alert" : "status"} className={`text-sm font-semibold ${msg.tone === "error" ? "text-red" : "text-green"}`}>
            {msg.text}
          </p>
        )}
      </div>
    </form>
  );
}
