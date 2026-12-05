"use client";

import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState, useTransition } from "react";
import { createStaff, removeStaff, resetStaffPassword, setStaffDisabled, setStaffLevel } from "@/app/admin/(panel)/team/actions";
import type { StaffMember } from "@/lib/server/admin-data";
import { Badge, btnDanger, btnPrimary, btnSecondary, Field, fmtDate, inputCls } from "./ui";

export const levelLabel = { super: "Super admin", admin: "Admin" } as const;

export function NewStaffForm() {
  const router = useRouter();
  const [state, action, pending] = useActionState(createStaff, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!state?.ok) return;
    formRef.current?.reset();
    router.refresh();
  }, [state, router]);
  const err = (f: string) => state?.fields?.[f];
  return (
    <form
      ref={formRef}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="space-y-4 p-4"
      noValidate
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Name" htmlFor="staff-name">
          <input id="staff-name" name="name" autoComplete="off" aria-invalid={Boolean(err("name"))} className={inputCls} />
        </Field>
        <Field label="Email" htmlFor="staff-email" hint="They sign in with this.">
          <input id="staff-email" name="email" type="email" autoComplete="off" aria-invalid={Boolean(err("email"))} className={inputCls} />
        </Field>
        <Field label="Temporary password" htmlFor="staff-password" hint="At least 8 characters. Share it privately; they can change it after signing in.">
          <input id="staff-password" name="password" type="text" autoComplete="new-password" spellCheck={false} aria-invalid={Boolean(err("password"))} className={`${inputCls} font-mono`} />
        </Field>
        <Field label="Level" htmlFor="staff-level" hint="Admins manage products, categories and orders. Super admins can also manage the team, delivery fees, deletions and refunds.">
          <select id="staff-level" name="level" defaultValue="admin" className={inputCls}>
            <option value="admin">Admin</option>
            <option value="super">Super admin</option>
          </select>
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={pending} className={btnPrimary}>
          {pending ? "Creating…" : "Create account"}
        </button>
        {state?.ok && !pending && <span role="status" className="text-sm font-semibold text-green">Account created.</span>}
        {state?.error && (
          <p role="alert" className="text-sm font-semibold text-red">
            {state.error}
          </p>
        )}
      </div>
    </form>
  );
}

export function StaffRow({ member, isMe }: { member: StaffMember; isMe: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [resetting, setResetting] = useState(false);
  const [password, setPassword] = useState("");

  const run = (fn: () => Promise<{ ok?: boolean; error?: string } | undefined>, okText: string) =>
    start(async () => {
      const res = await fn();
      setMsg(res?.error ? { tone: "error", text: res.error } : { tone: "ok", text: okText });
      if (!res?.error) router.refresh();
    });

  return (
    <div className="space-y-3 px-4 py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 font-semibold">
            {member.name}
            {isMe && <span className="text-xs font-normal text-muted">(you)</span>}
            <Badge tone={member.level === "super" ? "blue" : "neutral"}>{levelLabel[member.level]}</Badge>
            {member.banned && <Badge tone="red">Disabled</Badge>}
          </p>
          <p className="truncate text-sm text-ink-2">{member.email}</p>
          <p className="text-xs text-muted">Added {fmtDate(member.createdAt, false)}</p>
        </div>
        {!isMe && (
          <div className="flex flex-wrap gap-2">
            <select
              aria-label={`Level for ${member.name}`}
              value={member.level}
              disabled={pending}
              onChange={(e) => {
                const level = e.target.value as "super" | "admin";
                run(() => setStaffLevel(member.userId, level), `Now ${levelLabel[level].toLowerCase()}.`);
              }}
              className={`${inputCls} w-auto`}
            >
              <option value="admin">Admin</option>
              <option value="super">Super admin</option>
            </select>
            <button type="button" disabled={pending} className={btnSecondary} onClick={() => setResetting((v) => !v)}>
              Set password
            </button>
            <button
              type="button"
              disabled={pending}
              className={btnSecondary}
              onClick={() => run(() => setStaffDisabled(member.userId, !member.banned), member.banned ? "Account enabled." : "Account disabled and signed out.")}
            >
              {member.banned ? "Enable" : "Disable"}
            </button>
            <button
              type="button"
              disabled={pending}
              className={btnDanger}
              onClick={() => {
                if (!confirm(`Remove ${member.name} (${member.email})? Their account is deleted and they can no longer sign in.`)) return;
                run(() => removeStaff(member.userId), "Removed.");
              }}
            >
              Remove
            </button>
          </div>
        )}
      </div>
      {resetting && !isMe && (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              const res = await resetStaffPassword(member.userId, password);
              if (!res?.error) {
                setPassword("");
                setResetting(false);
              }
              return res;
            }, "Password set. They've been signed out everywhere.");
          }}
        >
          <Field label="New temporary password" htmlFor={`pw-${member.userId}`} className="min-w-64 flex-1">
            <input id={`pw-${member.userId}`} value={password} onChange={(e) => setPassword(e.target.value)} type="text" autoComplete="new-password" spellCheck={false} className={`${inputCls} font-mono`} />
          </Field>
          <button disabled={pending} className={btnPrimary}>
            {pending ? "Saving…" : "Save password"}
          </button>
        </form>
      )}
      {msg && (
        <p role={msg.tone === "error" ? "alert" : "status"} className={`text-sm font-semibold ${msg.tone === "error" ? "text-red" : "text-green"}`}>
          {msg.text}
        </p>
      )}
    </div>
  );
}
