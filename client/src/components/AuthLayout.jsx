import BrandMark from "./BrandMark";

const workflowSteps = [
    {
        title: "Discover a problem",
        description: "Find a real engineering challenge worth solving.",
        icon: (
            <svg
                aria-hidden="true"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
            >
                <circle cx="10.8" cy="10.8" r="6.3" stroke="currentColor" strokeWidth="1.7" />
                <path d="m15.4 15.4 4.1 4.1" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
            </svg>
        )
    },
    {
        title: "Work through it together",
        description: "Share context and collaborate in a focused workspace.",
        icon: (
            <svg
                aria-hidden="true"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
            >
                <path d="M7 6v5a4 4 0 0 0 4 4h6" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
                <circle cx="7" cy="5.5" r="2.2" stroke="currentColor" strokeWidth="1.7" />
                <circle cx="7" cy="18.5" r="2.2" stroke="currentColor" strokeWidth="1.7" />
                <circle cx="18" cy="15" r="2.2" stroke="currentColor" strokeWidth="1.7" />
            </svg>
        )
    },
    {
        title: "Verify with a pull request",
        description: "Close the loop with a change that can be reviewed.",
        icon: (
            <svg
                aria-hidden="true"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
            >
                <path d="M7 6v12m0-7a4 4 0 0 0 4 4h6" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
                <circle cx="7" cy="5" r="2" stroke="currentColor" strokeWidth="1.7" />
                <circle cx="7" cy="19" r="2" stroke="currentColor" strokeWidth="1.7" />
                <circle cx="18" cy="15" r="2" stroke="currentColor" strokeWidth="1.7" />
            </svg>
        )
    }
];

function AuthLayout({ formEyebrow, formTitle, formDescription, children }) {
    return (
        <main className="mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-6xl items-center gap-8 px-4 py-7 sm:px-6 lg:grid-cols-2 lg:gap-10 lg:px-8 lg:py-10">
            <section
                aria-labelledby="auth-story-title"
                className="relative hidden min-h-[620px] flex-col justify-between overflow-hidden rounded-xl border border-primary bg-primary p-8 text-white sm:p-10 lg:flex xl:p-12"
            >
                <div>
                    <div className="flex items-center gap-3">
                        <BrandMark className="h-10 w-10 text-accent" />
                        <div>
                            <p className="text-lg font-semibold tracking-tight text-white">
                                Solvify
                            </p>
                            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-slate-300">
                                Developer collaboration
                            </p>
                        </div>
                    </div>

                    <p className="mt-12 text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">
                        Solve better, together
                    </p>
                    <h1
                        className="mt-4 max-w-lg text-3xl font-semibold leading-tight tracking-tight sm:text-4xl"
                        id="auth-story-title"
                    >
                        Better code starts with collaboration.
                    </h1>
                    <p className="mt-5 max-w-lg text-base leading-7 text-slate-300">
                        Bring a real coding problem, work through it with another
                        developer, and verify the outcome with a pull request.
                    </p>
                </div>

                <div className="mt-10 rounded-xl border border-white/10 bg-white/[0.04] p-5 sm:p-6">
                    <div className="mb-5 flex items-center justify-between">
                        <p className="text-sm font-semibold text-white">
                            How Solvify works
                        </p>
                        <span className="text-xs font-medium text-slate-400">
                            From challenge to change
                        </span>
                    </div>

                    <ol className="space-y-1">
                        {workflowSteps.map((step, index) => (
                            <li className="flex gap-4" key={step.title}>
                                <div className="flex w-10 shrink-0 flex-col items-center">
                                    <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-blue-200">
                                        {step.icon}
                                    </span>
                                    {index < workflowSteps.length - 1 && (
                                        <span
                                            aria-hidden="true"
                                            className="my-1 h-7 w-px bg-white/15"
                                        />
                                    )}
                                </div>
                                <div className="pb-4 pt-1">
                                    <p className="text-sm font-medium text-white">
                                        {step.title}
                                    </p>
                                    <p className="mt-1 text-sm leading-5 text-slate-400">
                                        {step.description}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </div>

                <p className="mt-8 text-sm text-slate-400">
                    Shared context. Thoughtful collaboration. Verifiable work.
                </p>
            </section>

            <section className="mx-auto w-full max-w-[480px]">
                <p className="mb-5 text-sm leading-6 text-secondary-text lg:hidden">
                    A focused space to collaborate on real developer challenges.
                </p>
                <div className="rounded-xl border border-border bg-surface p-6 shadow-sm sm:p-8">
                    <header className="mb-7">
                        <p className="text-sm font-semibold text-accent">
                            {formEyebrow}
                        </p>
                        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-primary">
                            {formTitle}
                        </h2>
                        <p className="mt-2 text-sm leading-6 text-secondary-text">
                            {formDescription}
                        </p>
                    </header>
                    {children}
                </div>
            </section>
        </main>
    );
}

export default AuthLayout;
