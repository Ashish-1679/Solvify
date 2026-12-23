import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import ParticipantProfileLink from "../components/ParticipantProfileLink";
import {
    EmptyState,
    ErrorMessage,
    LoadingState,
    PageHeader,
    SectionHeading,
    StatusBadge
} from "../components/PagePrimitives";

const primaryButtonClass =
    "inline-flex w-full items-center justify-center rounded-lg bg-accent px-3.5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const secondaryButtonClass =
    "inline-flex w-full items-center justify-center rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function SolverDashBoard() {
    const navigate = useNavigate();

    const [solverHistory, setsolverHistory] = useState([]);
    const [ActiveSessions, setActiveSessions] = useState([]);
    const [PendingRequests, setPendingRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("pending");
    const summaryTabRefs = useRef([]);

    const fetchData = useCallback(async () => {
        const response = await api.get("/workspace/solver");
        const history = await api.get("/workspace/solver/history");

        return {
            pendingRequests: response.data.pending_requests,
            activeSessions: response.data.active_problems,
            solverHistory: history.data.resolved_problems
        };
    }, []);

    useEffect(() => {
        let cancelled = false;

        const loadDashboard = async () => {
            try {
                const data = await fetchData();
                if (!cancelled) {
                    setPendingRequests(data.pendingRequests);
                    setActiveSessions(data.activeSessions);
                    setsolverHistory(data.solverHistory);
                }
            } catch (err) {
                if (!cancelled) {
                    setLoadError(
                        err.response?.data?.message ||
                        "Unable to load your dashboard"
                    );
                    console.log(err.response?.data || err.message);
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        loadDashboard();

        return () => {
            cancelled = true;
        };
    }, [fetchData]);

    const summaryCards = [
        { id: "pending", label: "Pending requests", count: PendingRequests.length },
        { id: "active", label: "Active collaborations", count: ActiveSessions.length },
        { id: "completed", label: "Completed collaborations", count: solverHistory.length }
    ];

    const handleSummaryKeyDown = (event, index) => {
        let nextIndex;

        if (event.key === "ArrowRight" || event.key === "ArrowDown") {
            nextIndex = (index + 1) % summaryCards.length;
        } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
            nextIndex = (index - 1 + summaryCards.length) % summaryCards.length;
        } else if (event.key === "Home") {
            nextIndex = 0;
        } else if (event.key === "End") {
            nextIndex = summaryCards.length - 1;
        }

        if (nextIndex !== undefined) {
            event.preventDefault();
            setSelectedCategory(summaryCards[nextIndex].id);
            summaryTabRefs.current[nextIndex]?.focus();
        }
    };

    return (
        <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
            <PageHeader
                description="Track the collaboration requests you have sent and continue work in your shared spaces."
                eyebrow="Your workspace"
                title="Contributor Dashboard"
            />

            {loading ? (
                <LoadingState label="Loading your dashboard…" />
            ) : loadError ? (
                <ErrorMessage>{loadError}</ErrorMessage>
            ) : (
                <>
                    <section
                        aria-label="Dashboard categories"
                        className="mb-9 grid grid-cols-1 gap-3 sm:grid-cols-3"
                        role="tablist"
                    >
                        {summaryCards.map((card, index) => {
                            const isSelected = selectedCategory === card.id;

                            return (
                                <button
                                    aria-controls="solver-dashboard-panel"
                                    aria-selected={isSelected}
                                    className={`w-full rounded-xl border p-4 text-left shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:p-5 ${
                                        isSelected
                                            ? "border-accent bg-accent/5 ring-1 ring-accent/20"
                                            : "border-border bg-surface hover:border-accent/40"
                                    }`}
                                    id={`solver-summary-${card.id}`}
                                    key={card.id}
                                    onClick={() => setSelectedCategory(card.id)}
                                    onKeyDown={(event) =>
                                        handleSummaryKeyDown(event, index)
                                    }
                                    ref={(element) => {
                                        summaryTabRefs.current[index] = element;
                                    }}
                                    role="tab"
                                    tabIndex={isSelected ? 0 : -1}
                                    type="button"
                                >
                                    <p className="text-sm font-medium leading-5 text-secondary-text">
                                        {card.label}
                                    </p>
                                    <p className="mt-3 text-3xl font-semibold tracking-tight text-primary">
                                        {card.count}
                                    </p>
                                </button>
                            );
                        })}
                    </section>

                    <div
                        aria-labelledby={`solver-summary-${selectedCategory}`}
                        id="solver-dashboard-panel"
                        role="tabpanel"
                        tabIndex={0}
                    >
                    {selectedCategory === "pending" && (
                    <section
                        aria-labelledby="pending-requests-title"
                        className="mb-10"
                    >
                        <SectionHeading
                            count={PendingRequests.length}
                            description="Requests waiting for a problem owner to respond."
                            id="pending-requests-title"
                            title="Pending collaboration requests"
                        />
                        {PendingRequests.length === 0 ? (
                            <EmptyState
                                description="Requests you send will remain here while they await a response."
                                title="No pending requests"
                            />
                        ) : (
                            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                                {PendingRequests.map((problem) => (
                                    <article
                                        className="rounded-xl border border-border bg-surface p-5 shadow-sm"
                                        key={problem._id}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <h3 className="text-base font-semibold leading-6 text-primary">
                                                {problem.title}
                                            </h3>
                                            {problem.status && (
                                                <StatusBadge status={problem.status} />
                                            )}
                                        </div>
                                        <p className="mt-3 line-clamp-3 text-sm leading-6 text-secondary-text">
                                            {problem.description}
                                        </p>
                                        <p className="mt-4 rounded-lg border border-warning/25 bg-warning/10 px-3 py-2 text-sm text-primary">
                                            Waiting for acceptance
                                        </p>
                                    </article>
                                ))}
                            </div>
                        )}
                    </section>
                    )}

                    {selectedCategory === "active" && (
                    <section
                        aria-labelledby="active-collaborations-title"
                        className="mb-10"
                    >
                        <SectionHeading
                            count={ActiveSessions.length}
                            description="Shared workspaces that are ready for you to continue."
                            id="active-collaborations-title"
                            title="Active collaborations"
                        />
                        {ActiveSessions.length === 0 ? (
                            <EmptyState
                                description="Accepted requests will appear here while collaboration is in progress."
                                title="No active collaborations"
                            />
                        ) : (
                            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                                {ActiveSessions.map((problem) => (
                                    <article
                                        className="flex h-full flex-col rounded-xl border border-border bg-surface p-5 shadow-sm"
                                        key={problem._id}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <h3 className="text-base font-semibold leading-6 text-primary">
                                                {problem.title}
                                            </h3>
                                            <StatusBadge status={problem.status} />
                                        </div>
                                        <p className="mt-3 line-clamp-4 flex-1 text-sm leading-6 text-secondary-text">
                                            {problem.description}
                                        </p>
                                        <div className="mt-3 flex items-center gap-1">
                                            <span className="text-sm font-medium text-secondary-text">
                                                Owner
                                            </span>
                                            <ParticipantProfileLink
                                                label="Owner"
                                                userId={problem.askerId}
                                            />
                                        </div>
                                        <button
                                            className={`${primaryButtonClass} mt-5`}
                                            onClick={() =>
                                                navigate(`/fix-room/${problem._id}`)
                                            }
                                            type="button"
                                        >
                                            Open Fix Room
                                        </button>
                                    </article>
                                ))}
                            </div>
                        )}
                    </section>
                    )}

                    {selectedCategory === "completed" && (
                    <section aria-labelledby="completed-collaborations-title">
                        <SectionHeading
                            count={solverHistory.length}
                            description="Completed workspaces remain available as collaboration history."
                            id="completed-collaborations-title"
                            title="Completed collaborations"
                        />
                        {solverHistory.length === 0 ? (
                            <EmptyState
                                description="Completed collaborations will be available here for reference."
                                title="No completed collaborations"
                            />
                        ) : (
                            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                                {solverHistory.map((problem) => (
                                    <article
                                        className="rounded-xl border border-border bg-surface p-5 shadow-sm"
                                        key={problem._id}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <h3 className="text-base font-semibold leading-6 text-primary">
                                                {problem.title}
                                            </h3>
                                            <StatusBadge status={problem.status} />
                                        </div>
                                        <p className="mt-3 line-clamp-3 text-sm leading-6 text-secondary-text">
                                            {problem.description}
                                        </p>
                                        <div className="mt-3 flex items-center gap-1">
                                            <span className="text-sm font-medium text-secondary-text">
                                                Owner
                                            </span>
                                            <ParticipantProfileLink
                                                label="Owner"
                                                userId={problem.askerId}
                                            />
                                        </div>
                                        <button
                                            className={`${secondaryButtonClass} mt-5`}
                                            onClick={() =>
                                                navigate(`/fix-room/${problem._id}`)
                                            }
                                            type="button"
                                        >
                                            View Fix Room
                                        </button>
                                    </article>
                                ))}
                            </div>
                        )}
                    </section>
                    )}
                    </div>
                </>
            )}
        </main>
    );
}

export default SolverDashBoard;
