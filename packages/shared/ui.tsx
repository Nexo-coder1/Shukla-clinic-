import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Check, Pill, Search, X } from "lucide-react";
export function PageTitle({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {description && <p className="muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
export function Badge({
  children,
  tone = "green",
}: {
  children: ReactNode;
  tone?: string;
}) {
  return <span className={`badge ${tone}`}>{children}</span>;
}
export function Empty({
  title = "Nothing here yet",
  children,
}: {
  title?: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <span className="icon-tile">
        <Pill />
      </span>
      <h3>{title}</h3>
      <p className="muted">{children}</p>
    </div>
  );
}
export function Steps({ step, labels }: { step: number; labels: string[] }) {
  return (
    <ol className="steps">
      {labels.map((label, i) => (
        <li key={label} className={i <= step ? "active" : ""}>
          <span>{i < step ? <Check size={16} /> : i + 1}</span>
          <b>{label}</b>
        </li>
      ))}
    </ol>
  );
}
export function SearchBox({
  value,
  onChange,
  placeholder = "Search medicines, salts or brands...",
}: {
  value: string;
  onChange: (s: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="searchbox">
      <Search size={20} />
      <span className="sr-only">{placeholder}</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </label>
  );
}
export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="modal card"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
        }}
      >
        <div className="section-heading">
          <h2>{title}</h2>
          <button
            type="button"
            className="icon-button"
            aria-label="Close dialog"
            onClick={onClose}
            autoFocus
          >
            <X />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
export function Back({
  to,
  children = "Back",
}: {
  to: string;
  children?: ReactNode;
}) {
  return (
    <Link className="back-link" to={to}>
      <ArrowLeft size={16} />
      {children}
    </Link>
  );
}
export function QuickLink({
  to,
  icon,
  title,
  description,
}: {
  to: string;
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Link className="quick-link card" to={to}>
      <span className="icon-tile">{icon}</span>
      <div>
        <h3>{title}</h3>
        <p className="muted">{description}</p>
      </div>
      <ArrowUpRight size={19} />
    </Link>
  );
}
export function ActionTile({
  to,
  icon,
  title,
  hint,
  primary = false,
}: {
  to: string;
  icon: ReactNode;
  title: string;
  hint: string;
  primary?: boolean;
}) {
  return (
    <Link className={`action-tile${primary ? " primary" : ""}`} to={to}>
      <div className="tile-head">
        <span className="icon-tile">{icon}</span>
        <ArrowUpRight className="tile-arrow" size={22} />
      </div>
      <div>
        <h3>{title}</h3>
        <p>{hint}</p>
      </div>
    </Link>
  );
}
export function Notice({
  children,
  tone = "",
}: {
  children: ReactNode;
  tone?: string;
}) {
  return (
    <div className={`notice ${tone}`} role="status">
      {children}
    </div>
  );
}
