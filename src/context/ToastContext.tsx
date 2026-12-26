import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Alert02Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  InformationCircleIcon,
} from '@hugeicons/core-free-icons';

export type ToastTone = 'success' | 'info' | 'warning' | 'error';

export interface ToastAction {
  label: string;
  icon?: typeof InformationCircleIcon;
  onClick: () => void;
}

export interface ToastOptions {
  title: string;
  description?: string;
  tone?: ToastTone;
  duration?: number;
  icon?: typeof InformationCircleIcon;
  action?: ToastAction;
}

interface ToastItem extends Required<Pick<ToastOptions, 'title' | 'tone' | 'duration'>> {
  id: string;
  description?: string;
  icon?: typeof InformationCircleIcon;
  action?: ToastAction;
}

interface ToastContextValue {
  show: (options: ToastOptions) => string;
  dismiss: (id: string) => void;
  success: (options: Omit<ToastOptions, 'tone'>) => string;
  info: (options: Omit<ToastOptions, 'tone'>) => string;
  warning: (options: Omit<ToastOptions, 'tone'>) => string;
  error: (options: Omit<ToastOptions, 'tone'>) => string;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const ToastCard: React.FC<{
  item: ToastItem;
  indexFromFront: number;
  totalCount: number;
  stackExpanded: boolean;
  onDismiss: (id: string) => void;
}> = ({ item, indexFromFront, totalCount, stackExpanded, onDismiss }) => {
  const [paused, setPaused] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const startXRef = useRef<number | null>(null);
  const remainingRef = useRef(item.duration);
  const startedAtRef = useRef<number>(Date.now());
  const timerRef = useRef<number | null>(null);

  const isCollapsedBehind = !stackExpanded && indexFromFront > 0;
  const effectivePaused = paused || stackExpanded || isCollapsedBehind;

  const triggerDismiss = useCallback(() => {
    if (leaving) return;
    setLeaving(true);
    window.setTimeout(() => onDismiss(item.id), 180);
  }, [item.id, leaving, onDismiss]);

  useEffect(() => {
    if (effectivePaused || leaving || item.duration <= 0) return;

    startedAtRef.current = Date.now();
    timerRef.current = window.setTimeout(() => {
      triggerDismiss();
    }, remainingRef.current);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      const elapsed = Date.now() - startedAtRef.current;
      remainingRef.current = Math.max(0, remainingRef.current - elapsed);
    };
  }, [effectivePaused, leaving, item.duration, triggerDismiss]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    startXRef.current = e.clientX;
    setIsDragging(true);
    setPaused(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || startXRef.current === null) return;
    const delta = e.clientX - startXRef.current;
    setDragX(Math.max(0, delta));
  };

  const finishSwipe = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
    startXRef.current = null;

    if (dragX > 85) {
      triggerDismiss();
    } else {
      setDragX(0);
      setPaused(false);
    }
  };

  const defaultIcon =
    item.tone === 'success'
      ? CheckmarkCircle02Icon
      : item.tone === 'warning' || item.tone === 'error'
      ? Alert02Icon
      : InformationCircleIcon;

  const badgeStyles =
    item.tone === 'success'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-600'
      : item.tone === 'warning'
      ? 'border-amber-200 bg-amber-50 text-amber-600'
      : item.tone === 'error'
      ? 'border-rose-200 bg-rose-50 text-rose-600'
      : 'border-[#D4C6FB] bg-[#F4F0FF] text-[#5628D9]';

  const progressColor =
    item.tone === 'success'
      ? 'bg-emerald-500'
      : item.tone === 'warning'
      ? 'bg-amber-500'
      : item.tone === 'error'
      ? 'bg-rose-500'
      : 'bg-[#5628D9]';

  const translateX = leaving ? '115%' : `${dragX}px`;
  const stackScale = isCollapsedBehind ? Math.max(0.84, 1 - indexFromFront * 0.05) : 1;
  const stackTranslateY = isCollapsedBehind ? indexFromFront * 6 : 0;
  const stackOpacity = isCollapsedBehind
    ? indexFromFront > 2
      ? 0
      : Math.max(0.55, 1 - indexFromFront * 0.18)
    : 1;
  const opacity = leaving ? 0 : isDragging ? Math.max(0.15, 1 - dragX / 190) : stackOpacity;

  return (
    <div
      role="status"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        if (!isDragging) setPaused(false);
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishSwipe}
      onPointerCancel={finishSwipe}
      style={{
        zIndex: totalCount - indexFromFront,
        marginBottom: isCollapsedBehind ? '-76px' : '0px',
        transform: `translate3d(${translateX}, ${stackTranslateY}px, 0) scale(${stackScale})`,
        transformOrigin: 'bottom center',
        opacity,
        transition: isDragging
          ? 'none'
          : 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1), margin 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease',
        touchAction: 'pan-y',
      }}
      className={`kw-toast-in relative cursor-grab overflow-hidden rounded-2xl border border-[#D4C6FB] bg-white/95 shadow-xl shadow-[#35168A]/12 backdrop-blur-md active:cursor-grabbing ${
        isCollapsedBehind ? 'pointer-events-none select-none' : 'pointer-events-auto'
      }`}
    >
      {!stackExpanded && indexFromFront === 0 && totalCount > 1 && (
        <div className="flex items-center justify-between border-b border-[#F4F0FF] bg-[#F8F6FF]/85 px-3.5 py-1 text-[10px] font-semibold text-[#5628D9]">
          <span>{totalCount} notifications</span>
          <span>Hover to expand</span>
        </div>
      )}
      <div className="flex items-start gap-3 p-3.5 pr-3">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${badgeStyles}`}
        >
          <HugeiconsIcon
            icon={item.icon ?? defaultIcon}
            size={18}
            strokeWidth={2}
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h4 className="font-['IBM_Plex_Sans'] text-xs font-bold text-slate-900 sm:text-[13px]">
              {item.title}
            </h4>
            <button
              type="button"
              onClick={triggerDismiss}
              aria-label="Dismiss notification"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-[#F4F0FF] hover:text-[#35168A]"
            >
              <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={2} />
            </button>
          </div>

          {item.description && (
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
              {item.description}
            </p>
          )}

          {item.action && (
            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  item.action?.onClick();
                  triggerDismiss();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#5628D9] px-2.5 py-1.5 font-['Open_Sans'] text-[11px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#461EB8]"
              >
                {item.action.icon && (
                  <HugeiconsIcon
                    icon={item.action.icon}
                    size={13}
                    strokeWidth={2}
                  />
                )}
                <span>{item.action.label}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Countdown timer bar */}
      {item.duration > 0 && (
        <div className="h-[3px] w-full bg-[#F4F0FF]">
          <div
            className={`h-full origin-left ${progressColor}`}
            style={{
              animation: `kwToastTimer ${item.duration}ms linear forwards`,
              animationPlayState: effectivePaused ? 'paused' : 'running',
            }}
          />
        </div>
      )}
    </div>
  );
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [stackExpanded, setStackExpanded] = useState(false);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => {
      const next = prev.filter((t) => t.id !== id);
      if (next.length <= 1) setStackExpanded(false);
      return next;
    });
  }, []);

  const show = useCallback((options: ToastOptions) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const next: ToastItem = {
      id,
      title: options.title,
      description: options.description,
      tone: options.tone ?? 'info',
      duration: options.duration ?? 4500,
      icon: options.icon,
      action: options.action,
    };
    setToasts((prev) => [...prev.slice(-4), next]);
    return id;
  }, []);

  const success = useCallback(
    (options: Omit<ToastOptions, 'tone'>) => show({ ...options, tone: 'success' }),
    [show]
  );
  const info = useCallback(
    (options: Omit<ToastOptions, 'tone'>) => show({ ...options, tone: 'info' }),
    [show]
  );
  const warning = useCallback(
    (options: Omit<ToastOptions, 'tone'>) => show({ ...options, tone: 'warning' }),
    [show]
  );
  const error = useCallback(
    (options: Omit<ToastOptions, 'tone'>) => show({ ...options, tone: 'error' }),
    [show]
  );

  return (
    <ToastContext.Provider value={{ show, dismiss, success, info, warning, error }}>
      {children}
      <div
        aria-label="Notifications"
        onMouseEnter={() => {
          if (toasts.length > 1) setStackExpanded(true);
        }}
        onMouseLeave={() => setStackExpanded(false)}
        onClick={() => {
          if (toasts.length > 1 && !stackExpanded) setStackExpanded(true);
        }}
        className={`fixed right-3 bottom-3 z-[110] flex w-[calc(100vw-1.5rem)] max-w-sm flex-col gap-2.5 sm:right-5 sm:bottom-5 ${
          toasts.length > 0 ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        {toasts.map((item, idx) => (
          <ToastCard
            key={item.id}
            item={item}
            indexFromFront={toasts.length - 1 - idx}
            totalCount={toasts.length}
            stackExpanded={stackExpanded}
            onDismiss={dismiss}
          />
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
