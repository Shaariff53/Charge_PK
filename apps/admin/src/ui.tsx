import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { ApiRequestError, privateImage } from './api/client';
import { STATUS_LABEL, STATUS_TONE, label, type Tone } from './lib/format';

/* ---------- Buttons and badges ---------- */

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost'; busy?: boolean; size?: 'md' | 'sm' };

export function Button({ variant = 'secondary', busy, size = 'md', disabled, children, className, ...rest }: ButtonProps) {
  return (
    <button type="button" {...rest} className={`btn btn-${variant} btn-${size} ${className ?? ''}`} disabled={disabled || busy} aria-busy={busy || undefined}>
      {busy ? <span className="spinner" aria-hidden /> : null}
      {children}
    </button>
  );
}

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export const StatusBadge = ({ status }: { status: string }) => <Badge tone={STATUS_TONE[status] ?? 'neutral'}>{label(STATUS_LABEL, status)}</Badge>;

/* ---------- Layout ---------- */

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle ? <p className="muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="row gap-sm">{actions}</div> : null}
    </header>
  );
}

export function Section({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="section">
      <div className="section-head">
        <h2>{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Label/value pairs. */
export function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="facts">
      {items.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Filters<T extends string>({ value, options, onChange, label: aria }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="filters" role="tablist" aria-label={aria}>
      {options.map(([v, text]) => (
        <button key={v} type="button" role="tab" aria-selected={v === value} className={v === value ? 'filter active' : 'filter'} onClick={() => onChange(v)}>
          {text}
        </button>
      ))}
    </div>
  );
}

/* ---------- States ---------- */

export const Loading = ({ what = 'Loading' }: { what?: string }) => (
  <div className="state" role="status">
    <span className="spinner" aria-hidden /> {what}…
  </div>
);

export const Empty = ({ children }: { children: ReactNode }) => <div className="state empty">{children}</div>;

export function ErrorNote({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message = error instanceof Error ? error.message : 'Something went wrong.';
  return (
    <div className="error-note" role="alert">
      <span>{message}</span>
      {onRetry ? (
        <Button size="sm" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}

/* ---------- Form fields ---------- */

export function Field({ label: text, hint, error, children }: { label: string; hint?: string; error?: string; children: (id: string, describedBy?: string) => ReactNode }) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div className="field">
      <label htmlFor={id}>{text}</label>
      {children(id, hint || error ? hintId : undefined)}
      {error ? (
        <p id={hintId} className="field-error">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="field-hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** The message for one field from a validation error, if the API sent one. */
export const fieldError = (error: unknown, path: string) => (error instanceof ApiRequestError ? error.fields.find((f) => f.path === path)?.message : undefined);

/* ---------- Dialog ---------- */

/** A modal built on <dialog>: focus is trapped, Escape closes it, the page behind is inert. */
export function Dialog({ open, title, onClose, children, footer, wide }: { open: boolean; title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className={wide ? 'dialog wide' : 'dialog'} onClose={onClose} aria-labelledby={titleId}>
      {open ? (
        <>
          <div className="dialog-head">
            <h2 id={titleId}>{title}</h2>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
              ×
            </button>
          </div>
          <div className="dialog-body">{children}</div>
          {footer ? <div className="dialog-foot">{footer}</div> : null}
        </>
      ) : null}
    </dialog>
  );
}

/* ---------- Toasts ---------- */

type Toast = { id: number; text: string; tone: 'success' | 'danger' };
const ToastContext = createContext<(text: string, tone?: Toast['tone']) => void>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const show = useCallback((text: string, tone: Toast['tone'] = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.tone}`}>
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/* ---------- Private images ---------- */

/**
 * An identity document or dispute photo. These need the staff token, so the image is fetched and
 * shown from a blob: URL that is freed when it leaves the screen. Nothing is written to disk.
 */
export function PrivateImage({ path, alt }: { path: string; alt: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [zoom, setZoom] = useState(false);
  useEffect(() => {
    let url: string | null = null;
    let live = true;
    privateImage(path)
      .then((u) => {
        url = u;
        if (live) setSrc(u);
        else URL.revokeObjectURL(u);
      })
      .catch((e: unknown) => live && setFailed(e instanceof Error ? e.message : 'Could not load'));
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [path]);
  if (failed) return <div className="thumb thumb-failed">{failed}</div>;
  if (!src) return <div className="thumb thumb-loading" aria-label={`Loading ${alt}`} />;
  return (
    <>
      <button type="button" className="thumb" onClick={() => setZoom(true)} aria-label={`Open ${alt}`}>
        <img src={src} alt={alt} />
      </button>
      <Dialog open={zoom} title={alt} onClose={() => setZoom(false)} wide>
        <img className="zoomed" src={src} alt={alt} />
      </Dialog>
    </>
  );
}

export function PublicImage({ src, alt }: { src: string; alt: string }) {
  const [zoom, setZoom] = useState(false);
  return (
    <>
      <button type="button" className="thumb" onClick={() => setZoom(true)} aria-label={`Open ${alt}`}>
        <img src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer" />
      </button>
      <Dialog open={zoom} title={alt} onClose={() => setZoom(false)} wide>
        <img className="zoomed" src={src} alt={alt} referrerPolicy="no-referrer" />
      </Dialog>
    </>
  );
}
