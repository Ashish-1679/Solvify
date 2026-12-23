function BrandMark({ className = "h-9 w-9" }) {
    return (
        <svg
            aria-hidden="true"
            className={className}
            fill="none"
            viewBox="0 0 36 36"
        >
            <rect
                width="36"
                height="36"
                rx="9"
                fill="currentColor"
            />
            <path
                d="M12 9v6a4 4 0 0 0 4 4h8"
                stroke="white"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
            />
            <path
                d="M12 27v-4a4 4 0 0 1 4-4"
                stroke="white"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
            />
            <circle cx="12" cy="9" r="2.5" fill="#93C5FD" />
            <circle cx="12" cy="27" r="2.5" fill="#93C5FD" />
            <circle cx="24" cy="19" r="2.5" fill="white" />
        </svg>
    );
}

export default BrandMark;
