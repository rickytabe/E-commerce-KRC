"use client";

import { startTopLoader, stopTopLoader } from "@/components/top-loader";

import { CheckCircle2, AlertCircle, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { btnDanger, btnPrimary, btnSecondary } from "./ui";

/* One place for "it worked" notices (toasts) and "are you sure?" dialogs,
   so every page in the dashboard says these things the same way. */

type Toast = { id: number; text: string; tone: "ok" | "error"; action?: { label: string; run: () => void } };
type ConfirmOpts = { title: string; body?: React.ReactNode; confirm: string; danger?: boolean; cancel?: string };

const Ctx = createContext<{
  toast: (text: string, opts?: { tone?: "ok" | "error"; action?: Toast["action"] }) => void;
  confirm: (o: ConfirmOpts) => Promise<boolean>;
} | null>(null);

export function useToast() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useToast needs AdminFeedback");
  return c.toast;
}

export function useConfirm() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useConfirm needs AdminFeedback");
  return c.confirm;
}

let nextId = 1;

/** Runs a server action; a thrown error (signed out, offline, server down) comes back as { error } instead of crashing the page. */
export async function safely<T extends { error?: string } | undefined | void>(fn: () => Promise<T>): Promise<T | { error: string }> {
  try {
    return await fn();
  } catch (e) {
    if (e && typeof e === "object" && "digest" in e && String((e as { digest?: string }).digest).startsWith("NEXT_REDIRECT")) throw e;
    return { error: "That didn't work. You may have been signed out, or the connection dropped. Reload the page and try again." };
  }
}

export function AdminFeedback({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [dialog, setDialog] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback<NonNullable<React.ContextType<typeof Ctx>>["toast"]>((text, opts) => {
    const id = nextId++;
    setToasts((t) => [...t.slice(-2), { id, text, tone: opts?.tone ?? "ok", action: opts?.action }]);
    setTimeout(() => dismiss(id), opts?.action ? 7000 : 4000);
  }, [dismiss]);
  const confirm = useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setDialog({ ...o, resolve })), []);

  return (
    <Ctx.Provider value={{ toast, confirm }}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] z-50 flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-6 sm:items-end">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.tone === "error" ? "alert" : "status"}
            className="toast-in pointer-events-auto flex max-w-sm items-center gap-3 rounded-lg bg-ink px-4 py-3 text-sm text-white shadow-lg"
          >
            {t.tone === "ok" ? <CheckCircle2 className="size-4 shrink-0 text-[#7ed3a4]" aria-hidden /> : <AlertCircle className="size-4 shrink-0 text-[#ff9b8f]" aria-hidden />}
            <span className="min-w-0 flex-1">{t.text}</span>
            {t.action && (
              <button
                type="button"
                className="shrink-0 rounded px-2 py-1 font-semibold text-[#9fd0ff] hover:bg-white/10"
                onClick={() => {
                  t.action!.run();
                  dismiss(t.id);
                }}
              >
                {t.action.label}
              </button>
            )}
            <button type="button" aria-label="Dismiss" className="-mr-1 grid size-6 shrink-0 place-items-center rounded text-white/60 hover:text-white" onClick={() => dismiss(t.id)}>
              <X className="size-3.5" aria-hidden />
            </button>
          </div>
        ))}
      </div>
      {dialog && (
        <ConfirmDialog
          {...dialog}
          onClose={(v) => {
            dialog.resolve(v);
            setDialog(null);
          }}
        />
      )}
    </Ctx.Provider>
  );
}

function ConfirmDialog({ title, body, confirm, cancel = "Cancel", danger, onClose }: ConfirmOpts & { onClose: (v: boolean) => void }) {
  return (
    <Modal title={title} onClose={() => onClose(false)} size="sm">
      {body && <div className="px-5 text-sm text-ink-2">{body}</div>}
      <div className="flex flex-wrap justify-end gap-2 px-5 pb-5 pt-5">
        {/* Risky actions start on Cancel, so a stray Enter can't delete anything. */}
        <button type="button" data-autofocus={danger ? true : undefined} className={btnSecondary} onClick={() => onClose(false)}>
          {cancel}
        </button>
        <button type="button" data-autofocus={danger ? undefined : true} className={danger ? `${btnDanger} !border-red !bg-red !text-white hover:!bg-red/90` : btnPrimary} onClick={() => onClose(true)}>
          {confirm}
        </button>
      </div>
    </Modal>
  );
}

/** A centred dialog on the native <dialog> element: focus is trapped, Esc closes, the page behind can't be clicked. */
export function Modal({
  title,
  onClose,
  children,
  size = "md",
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  size?: "sm" | "md";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) {
      d.showModal();
      // showModal() focuses the first button (the close X); start on the main field or action instead.
      d.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    }
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      className={`modal-in m-auto w-[calc(100%-2rem)] rounded-xl bg-white p-0 text-ink shadow-xl backdrop:bg-ink/40 ${size === "sm" ? "max-w-md" : "max-w-lg"}`}
    >
      <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-5">
        <h2 id="modal-title" className="text-lg font-bold leading-snug">
          {title}
        </h2>
        <button type="button" aria-label="Close" onClick={onClose} className="-mr-1 -mt-1 grid size-8 shrink-0 place-items-center rounded text-muted hover:bg-surface hover:text-ink">
          <X className="size-4" aria-hidden />
        </button>
      </div>
      {children}
    </dialog>
  );
}

/** Shows a toast once when the page was reached with ?saved=1 (or similar), then removes the flag from the address. */
export function FlashToast({ text, param }: { text: string; param: string }) {
  const toast = useToast();
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    toast(text);
    const url = new URL(window.location.href);
    url.searchParams.delete(param);
    window.history.replaceState(window.history.state, "", url);
  }, [text, param, toast]);
  return null;
}

/**
 * Warns before leaving with unsaved changes: closing or reloading the tab
 * (browser prompt) and clicking any link inside the app (our own dialog).
 */
export function useUnsavedGuard(dirty: boolean) {
  const confirm = useConfirm();
  const router = useRouter();
  const dirtyRef = useRef(dirty);
  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);
  useEffect(() => {
    const beforeUnload = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) e.preventDefault();
    };
    const click = (e: MouseEvent) => {
      if (!dirtyRef.current || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      e.preventDefault();
      e.stopPropagation();
      stopTopLoader(); // the loader saw this click first; nothing loads unless they choose Leave
      confirm({
        title: "Leave without saving?",
        body: "Your changes on this page haven't been saved and will be lost.",
        confirm: "Leave",
        cancel: "Stay",
        danger: true,
      }).then((ok) => {
        if (ok) {
          dirtyRef.current = false;
          startTopLoader(url.href);
          router.push(url.pathname + url.search + url.hash);
        }
      });
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", click, true);
    };
  }, [confirm, router]);
  /** Call right before a save navigates away on purpose. */
  return useCallback(() => {
    dirtyRef.current = false;
  }, []);
}
