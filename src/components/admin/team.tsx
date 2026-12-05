"use client";

import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Copy, RefreshCw } from "lucide-react";
import { createStaff, removeStaff, resetStaffPassword, setStaffDisabled, setStaffLevel } from "@/app/admin/(panel)/team/actions";
import type { StaffMember } from "@/lib/server/admin-data";
import { safely, useConfirm, useToast } from "./feedback";
import { Badge, btnDanger, btnPrimary, btnSecondary, Field, fmtDate, inputAuto, inputCls } from "./ui";

export const levelLabel = { super: "Super admin", admin: "Admin" } as const;
const levelPowers = {
  admin: "They'll be able to manage products, categories and orders.",
  super: "They'll also be able to manage the team, change delivery fees, delete products and categories, and mark refunds.",
};

/** 12 characters, no look-alikes (0/O, 1/l/I), easy to read out or type from a message. */
function makePassword() {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint32Array(12));
  const raw = [...bytes].map((b) => chars[b % chars.length]).join("");
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8)}`;
}

/** A temporary password box with Generate and Copy buttons. */
function PasswordBox({ id, value, onChange, invalid }: { id: string; value: string; onChange: (v: string) => void; invalid?: boolean }) {
  const toast = useToast();
  return (
    <div className="flex gap-2">
      <input
        id={id}
        name="password"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        type="text"
        autoComplete="new-password"
        spellCheck={false}
        aria-invalid={invalid || undefined}
        className={`${inputCls} font-mono${invalid ? " border-red" : ""}`}
      />
      <button type="button" className={`${btnSecondary} shrink-0 px-3`} onClick={() => onChange(makePassword())} title="Make a strong password">
        <RefreshCw className="size-4" aria-hidden /> Generate
      </button>
      <button
        type="button"
        className={`${btnSecondary} shrink-0 px-3`}
        disabled={!value}
        aria-label="Copy password"
        title="Copy password"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            toast("Password copied. Send it to them privately.");
          } catch {
            toast("Couldn't copy. Select the password and copy it by hand.", { tone: "error" });
          }
        }}
      >
        <Copy className="size-4" aria-hidden />
      </button>
    </div>
  );
}

export function NewStaffForm() {
  const router = useRouter();
  const toast = useToast();
  const [state, action, pending] = useActionState(createStaff, undefined);
  // Empty on first render (a random value would differ between server and browser).
  const [password, setPassword] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const [lastState, setLastState] = useState(state);
  if (lastState !== state) {
    setLastState(state);
    if (state?.ok) setPassword("");
  }
  useEffect(() => {
    if (!state?.ok) return;
    toast("Account created. Share the email and password with them privately.");
    formRef.current?.reset();
    router.refresh();
  }, [state, router, toast]);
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
        <Field label="Name" htmlFor="staff-name" required error={err("name")}>
          <input id="staff-name" name="name" autoComplete="off" aria-invalid={Boolean(err("name"))} className={inputCls} />
        </Field>
        <Field label="Email" htmlFor="staff-email" required error={err("email")} hint="They sign in with this.">
          <input id="staff-email" name="email" type="email" autoComplete="off" aria-invalid={Boolean(err("email"))} className={inputCls} />
        </Field>
        <Field label="Temporary password" htmlFor="staff-password" required error={err("password")} hint="Click Generate for a strong one, then Copy it and send it privately. They can change it after signing in.">
          <PasswordBox id="staff-password" value={password} onChange={setPassword} invalid={Boolean(err("password"))} />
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
        {state?.error && !state.fields && (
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
  const toast = useToast();
  const confirm = useConfirm();
  const [pending, start] = useTransition();
  const [resetting, setResetting] = useState(false);
  const [password, setPassword] = useState("");

  const run = (fn: () => Promise<{ ok?: boolean; error?: string } | undefined>, okText: string, after?: () => void) =>
    start(async () => {
      const res = await safely(fn);
      if (res?.error) return toast(res.error, { tone: "error" });
      toast(okText);
      after?.();
      router.refresh();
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
              onChange={async (e) => {
                const level = e.target.value as "super" | "admin";
                const ok = await confirm({
                  title: level === "super" ? `Make ${member.name} a super admin?` : `Make ${member.name} a normal admin?`,
                  body: levelPowers[level],
                  confirm: level === "super" ? "Make super admin" : "Make admin",
                  danger: level === "super",
                });
                if (ok) run(() => setStaffLevel(member.userId, level), `${member.name} is now ${level === "super" ? "a super admin" : "an admin"}.`);
              }}
              className={`${inputAuto}`}
            >
              <option value="admin">Admin</option>
              <option value="super">Super admin</option>
            </select>
            <button
              type="button"
              disabled={pending}
              className={btnSecondary}
              onClick={() => {
                setResetting((v) => !v);
                setPassword((p) => p || makePassword());
              }}
            >
              Set password
            </button>
            <button
              type="button"
              disabled={pending}
              className={btnSecondary}
              onClick={async () => {
                if (member.banned) return run(() => setStaffDisabled(member.userId, false), `${member.name} can sign in again.`);
                const ok = await confirm({
                  title: `Disable ${member.name}?`,
                  body: "They'll be signed out straight away and can't sign in until you enable them again. Nothing they did is deleted.",
                  confirm: "Disable account",
                  danger: true,
                });
                if (ok) run(() => setStaffDisabled(member.userId, true), `${member.name} is disabled and signed out.`);
              }}
            >
              {member.banned ? "Enable" : "Disable"}
            </button>
            <button
              type="button"
              disabled={pending}
              className={btnDanger}
              onClick={async () => {
                const ok = await confirm({
                  title: `Remove ${member.name}?`,
                  body: `Their account (${member.email}) is deleted and they can no longer sign in. This can't be undone; to block them for now, disable the account instead.`,
                  confirm: "Remove account",
                  danger: true,
                });
                if (ok) run(() => removeStaff(member.userId), `${member.name} was removed.`);
              }}
            >
              Remove
            </button>
          </div>
        )}
      </div>
      {resetting && !isMe && (
        <form
          className="flex flex-wrap items-end gap-2 rounded-md border border-line bg-surface/50 p-3"
          onSubmit={(e) => {
            e.preventDefault();
            run(
              () => resetStaffPassword(member.userId, password),
              `New password set for ${member.name}. They've been signed out everywhere.`,
              () => {
                setPassword("");
                setResetting(false);
              },
            );
          }}
        >
          <Field label="New temporary password" htmlFor={`pw-${member.userId}`} hint="Copy it and send it to them privately." className="min-w-72 flex-1">
            <PasswordBox id={`pw-${member.userId}`} value={password} onChange={setPassword} />
          </Field>
          <button disabled={pending || password.length < 8} className={btnPrimary}>
            {pending ? "Saving…" : "Save password"}
          </button>
        </form>
      )}
    </div>
  );
}
