import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Alert02Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  InformationCircleIcon,
} from '@hugeicons/core-free-icons';

export type DialogTone = 'primary' | 'danger' | 'success';

export interface ConfirmOptions {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: DialogTone;
}

export interface AlertOptions {
  title: string;
  description: string;
  confirmLabel?: string;
  tone?: DialogTone;
}

interface ActiveDialogState {
  mode: 'confirm' | 'alert';
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  tone: DialogTone;
}

interface DialogContextValue {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  alert: (options: AlertOptions) => Promise<void>;
}

const DialogContext = createContext<DialogContextValue | null>(null);

export const DialogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dialog, setDialog] = useState<ActiveDialogState | null>(null);
  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const settle = useCallback((result: boolean) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setDialog(null);
    if (resolve) resolve(result);
  }, []);

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      if (resolverRef.current) {
        resolverRef.current(false);
      }
      resolverRef.current = resolve;
      setDialog({
        mode: 'confirm',
        title: options.title,
        description: options.description,
        confirmLabel: options.confirmLabel ?? 'Confirm',
        cancelLabel: options.cancelLabel ?? 'Cancel',
        tone: options.tone ?? 'primary',
      });
    });
  }, []);

  const alert = useCallback((options: AlertOptions) => {
    return new Promise<void>((resolve) => {
      if (resolverRef.current) {
        resolverRef.current(false);
      }
      resolverRef.current = () => resolve();
      setDialog({
        mode: 'alert',
        title: options.title,
        description: options.description,
        confirmLabel: options.confirmLabel ?? 'OK',
        cancelLabel: 'Cancel',
        tone: options.tone ?? 'primary',
      });
    });
  }, []);

  useEffect(() => {
    if (!dialog) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        settle(dialog.mode === 'alert');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialog, settle]);

  const toneIcon =
    dialog?.tone === 'danger'
      ? Alert02Icon
      : dialog?.tone === 'success'
      ? CheckmarkCircle02Icon
      : InformationCircleIcon;

  const toneBadgeClass =
    dialog?.tone === 'danger'
      ? 'border-rose-200 bg-rose-50 text-rose-600'
      : dialog?.tone === 'success'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-600'
      : 'border-[#D4C6FB] bg-[#F4F0FF] text-[#5628D9]';

  const confirmBtnClass =
    dialog?.tone === 'danger'
      ? 'bg-rose-600 text-white hover:bg-rose-700'
      : dialog?.tone === 'success'
      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
      : 'bg-[#5628D9] text-white hover:bg-[#461EB8]';

  return (
    <DialogContext.Provider value={{ confirm, alert }}>
      {children}
      {dialog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="kw-dialog-title"
          aria-describedby="kw-dialog-desc"
          className="fixed inset-0 z-[120] flex items-center justify-center p-4"
        >
          <div
            aria-hidden="true"
            onClick={() => settle(dialog.mode === 'alert')}
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[2px]"
          />
          <div className="kw-pop-in relative z-10 w-full max-w-md rounded-2xl border border-[#D4C6FB] bg-white p-5 shadow-2xl shadow-[#35168A]/15">
            <div className="flex items-start gap-3.5">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${toneBadgeClass}`}
              >
                <HugeiconsIcon icon={toneIcon} size={20} strokeWidth={1.9} />
              </div>
              <div className="min-w-0 flex-1">
                <h3
                  id="kw-dialog-title"
                  className="font-['IBM_Plex_Sans'] text-base font-bold text-slate-900"
                >
                  {dialog.title}
                </h3>
                <p
                  id="kw-dialog-desc"
                  className="mt-1.5 text-sm leading-relaxed text-slate-600"
                >
                  {dialog.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => settle(dialog.mode === 'alert')}
                aria-label="Close dialog"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-[#F4F0FF] hover:text-[#35168A]"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={15} strokeWidth={2} />
              </button>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              {dialog.mode === 'confirm' && (
                <button
                  type="button"
                  onClick={() => settle(false)}
                  className="rounded-lg border border-[#E6DEFF] bg-white px-3.5 py-2 font-['Open_Sans'] text-xs font-semibold text-slate-700 transition-colors hover:bg-[#F4F0FF] hover:text-[#35168A]"
                >
                  {dialog.cancelLabel}
                </button>
              )}
              <button
                type="button"
                autoFocus
                onClick={() => settle(true)}
                className={`rounded-lg px-4 py-2 font-['Open_Sans'] text-xs font-semibold shadow-xs transition-colors ${confirmBtnClass}`}
              >
                {dialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </DialogContext.Provider>
  );
};

export function useDialog(): DialogContextValue {
  const ctx = useContext(DialogContext);
  if (!ctx) {
    throw new Error('useDialog must be used within DialogProvider');
  }
  return ctx;
}
