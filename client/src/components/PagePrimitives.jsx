const statusStyles = {
    OPEN: "border-accent/20 bg-accent/5 text-accent",
    IN_DISCUSSION: "border-warning/25 bg-warning/10 text-primary",
    ACTIVE_CODING: "border-success/25 bg-success/10 text-primary",
    PR_SUBMITTED: "border-accent/20 bg-accent/5 text-accent",
    COMPLETED: "border-success/25 bg-success/10 text-primary"
};

export function PageHeader({ eyebrow, title, description, action }) {
    return (
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-3xl">
                {eyebrow && (
                    <p className="mb-2 text-sm font-semibold text-accent">
                        {eyebrow}
                    </p>
                )}
                <h1 className="text-3xl font-semibold tracking-tight text-primary sm:text-4xl">
                    {title}
                </h1>
                {description && (
                    <p className="mt-3 text-base leading-7 text-secondary-text">
                        {description}
                    </p>
                )}
            </div>
            {action}
        </div>
    );
}

export function SectionHeading({ id, title, description, count }) {
    return (
        <div className="mb-4 flex items-start justify-between gap-4">
            <div>
                <h2
                    className="text-lg font-semibold tracking-tight text-primary"
                    id={id}
                >
                    {title}
                </h2>
                {description && (
                    <p className="mt-1 text-sm leading-6 text-secondary-text">
                        {description}
                    </p>
                )}
            </div>
            {count !== undefined && (
                <span className="inline-flex min-w-8 items-center justify-center rounded-md border border-border bg-surface px-2.5 py-1 text-sm font-semibold text-secondary-text">
                    {count}
                </span>
            )}
        </div>
    );
}

export function StatusBadge({ status }) {
    return (
        <span
            aria-label={`Status: ${status || "unavailable"}`}
            className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-semibold tracking-wide ${
                statusStyles[status] || "border-border bg-background text-secondary-text"
            }`}
            title={status || "Status unavailable"}
        >
            {status || "Status unavailable"}
        </span>
    );
}

export function TagList({ tags, emptyLabel = "No tags" }) {
    if (!Array.isArray(tags) || tags.length === 0) {
        return (
            <p className="text-sm text-secondary-text">
                {emptyLabel}
            </p>
        );
    }

    return (
        <ul className="flex flex-wrap gap-2">
            {tags.map((tag, index) => (
                <li
                    className="rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-secondary-text"
                    key={`${tag}-${index}`}
                >
                    {tag}
                </li>
            ))}
        </ul>
    );
}

export function EmptyState({ title, description, action }) {
    return (
        <div className="rounded-xl border border-dashed border-border bg-surface px-5 py-8 text-center">
            <h3 className="text-sm font-semibold text-primary">
                {title}
            </h3>
            {description && (
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-secondary-text">
                    {description}
                </p>
            )}
            {action && <div className="mt-4">{action}</div>}
        </div>
    );
}

export function LoadingState({ label = "Loading..." }) {
    return (
        <div
            aria-live="polite"
            className="rounded-xl border border-border bg-surface px-5 py-8 text-center text-sm text-secondary-text"
            role="status"
        >
            {label}
        </div>
    );
}

export function ErrorMessage({ children }) {
    if (!children) return null;

    return (
        <p
            className="rounded-lg border border-error/20 bg-error/5 px-4 py-3 text-sm leading-6 text-error"
            role="alert"
        >
            {children}
        </p>
    );
}
