import { getReputationBadge } from "../utils/reputation";

function ReputationIcon({ icon, className }) {
    let shape;

    if (icon === "sprout") {
        shape = (
            <>
                <path d="M12 21v-9" />
                <path d="M12 14c-4.3 0-6.5-2.2-6.5-6.5C9.8 7.5 12 9.7 12 14Z" />
                <path d="M12 11c0-3.7 2.1-5.8 6.5-5.8 0 4.2-2.2 6.4-6.5 6.4" />
            </>
        );
    } else if (icon === "medal") {
        shape = (
            <>
                <circle cx="12" cy="9" r="5" />
                <path d="m8.5 13-1 7 4.5-2.5 4.5 2.5-1-7" />
            </>
        );
    } else if (icon === "award") {
        shape = (
            <>
                <path d="m12 3 2.6 5.2 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8L12 3Z" />
                <path d="m8.5 16.9-.8 4.1 4.3-2.2 4.3 2.2-.8-4.1" />
            </>
        );
    } else if (icon === "trophy") {
        shape = (
            <>
                <path d="M8 4h8v4a4 4 0 0 1-8 0V4Z" />
                <path d="M8 6H5v2a4 4 0 0 0 4 4m7-6h3v2a4 4 0 0 1-4 4m-3 0v4m-4 3h8m-7-3h6v3H9v-3Z" />
            </>
        );
    } else {
        shape = (
            <>
                <path d="m12 3 8 6-8 12L4 9l8-6Z" />
                <path d="M4 9h16M9 9l3 12 3-12M9 9l3-6 3 6" />
            </>
        );
    }

    return (
        <svg
            aria-hidden="true"
            className={className}
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
            viewBox="0 0 24 24"
        >
            {shape}
        </svg>
    );
}

function ReputationBadge({ reputation, compact = false }) {
    const badge = getReputationBadge(reputation);
    if (!badge) return null;

    return (
        <span
            aria-label={`${badge.name} achievement`}
            className={`inline-flex w-fit items-center gap-1.5 rounded-full border font-semibold ${
                compact ? "px-2 py-1 text-[11px]" : "px-3 py-1.5 text-xs"
            } ${badge.className}`}
        >
            <ReputationIcon
                className={compact ? "h-3.5 w-3.5" : "h-4 w-4"}
                icon={badge.icon}
            />
            {badge.name}
        </span>
    );
}

export default ReputationBadge;
