import { Link } from "react-router-dom";

function ParticipantProfileLink({ userId, label }) {
    if (!userId) return null;

    const accessibleLabel = `View ${label} Profile`;

    return (
        <Link
            aria-label={accessibleLabel}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-secondary-text transition-colors hover:bg-accent/10 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            title={accessibleLabel}
            to={`/profile/${userId}`}
        >
            <svg
                aria-hidden="true"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
                viewBox="0 0 24 24"
            >
                <circle cx="12" cy="8" r="3.5" />
                <path d="M5 20a7 7 0 0 1 14 0" />
            </svg>
        </Link>
    );
}

export default ParticipantProfileLink;
