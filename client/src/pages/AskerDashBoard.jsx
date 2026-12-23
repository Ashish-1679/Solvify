import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import ReputationBadge from "../components/ReputationBadge";
import ParticipantProfileLink from "../components/ParticipantProfileLink";
import {
    EmptyState,
    ErrorMessage,
    LoadingState,
    PageHeader,
    SectionHeading,
    StatusBadge,
    TagList
} from "../components/PagePrimitives";

const primaryButtonClass =
    "inline-flex items-center justify-center rounded-lg bg-accent px-3.5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const secondaryButtonClass =
    "inline-flex items-center justify-center rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const dangerButtonClass =
    "inline-flex items-center justify-center rounded-lg border border-error/25 bg-surface px-3.5 py-2.5 text-sm font-semibold text-error transition-colors hover:bg-error/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-error";

function AskerDashBoard() {
    const [MyOpenProblems, setMyOpenProblems] = useState([]);
    const [ResolvedProblems, setResolvedProblems] = useState([]);
    const [ActiveSessions, setActiveSessions] = useState([]);
    const [ReceivedRequests, setReceivedRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("open");
    const summaryTabRefs = useRef([]);

    const navigate = useNavigate();

    const fetchData = useCallback(async () => {
        const response = await api.get("/workspace/asker");
        const requestsResponse = await api.get("/requests/received");

        return {
            openProblems: response.data.open_problems,
            resolvedProblems: response.data.resolved_problems,
            activeSessions: response.data.active_problems,
            receivedRequests: requestsResponse.data.Requests
        };
    }, []);

    const applyDashboardData = useCallback((data) => {
        setMyOpenProblems(data.openProblems);
        setResolvedProblems(data.resolvedProblems);
        setActiveSessions(data.activeSessions);
        setReceivedRequests(data.receivedRequests);
    }, []);

    const refreshDashboard = async () => {
        setLoading(true);
        setLoadError("");

        try {
            const data = await fetchData();
            applyDashboardData(data);
        } catch (err) {
            setLoadError(
                err.response?.data?.message ||
                "Unable to load your dashboard"
            );
            console.log(err.response?.data || err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let cancelled = false;

        const loadDashboard = async () => {
            try {
                const data = await fetchData();
                if (!cancelled) {
                    applyDashboardData(data);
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
    }, [applyDashboardData, fetchData]);

    const handleDelete = async (id) => {
        try {
            await api.delete(`/problems/${id}`);
            await refreshDashboard();
        } catch (err) {
            alert(err.response?.data?.message || err.message);
        }
    };

    const handleAccept = async (problemId, solverId) => {
        try {
            await api.post(
                `/requests/accept/${problemId}`,
                { solverId }
            );

            await refreshDashboard();
        } catch (err) {
            alert(err.response?.data?.message || err.message);
        }
    };

    const handleReject = async (problemId, solverId) => {
        try {
            await api.post(
                `/requests/reject/${problemId}`,
                { solverId }
            );

            await refreshDashboard();
        } catch (err) {
            alert(err.response?.data?.message || err.message);
        }
    };

    const incomingRequestCount = ReceivedRequests.reduce(
        (total, request) => total + (request.requestingUsers?.length || 0),
        0
    );

    const summaryCards = [
        { id: "open", label: "Open problems", count: MyOpenProblems.length },
        { id: "requests", label: "Contribution Requests", count: incomingRequestCount },
        { id: "active", label: "Active collaborations", count: ActiveSessions.length },
        { id: "completed", label: "Completed collaborations", count: ResolvedProblems.length }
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
                description="Manage the challenges you have shared and the developers collaborating on them."
                eyebrow="Your workspace"
                title="Owner Dashboard"
            />

            {loading ? (
                <LoadingState label="Loading your dashboard…" />
            ) : loadError ? (
                <ErrorMessage>{loadError}</ErrorMessage>
            ) : (
                <>
                    <section
                        aria-label="Dashboard categories"
                        className="mb-9 grid grid-cols-2 gap-3 lg:grid-cols-4"
                        role="tablist"
                    >
                        {summaryCards.map((card, index) => {
                            const isSelected = selectedCategory === card.id;

                            return (
                                <button
                                    aria-controls="asker-dashboard-panel"
                                    aria-selected={isSelected}
                                    className={`w-full rounded-xl border p-4 text-left shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:p-5 ${
                                        isSelected
                                            ? "border-accent bg-accent/5 ring-1 ring-accent/20"
                                            : "border-border bg-surface hover:border-accent/40"
                                    }`}
                                    id={`asker-summary-${card.id}`}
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
                        aria-labelledby={`asker-summary-${selectedCategory}`}
                        id="asker-dashboard-panel"
                        role="tabpanel"
                        tabIndex={0}
                    >
                    {selectedCategory === "requests" && (
                    <section
                        aria-labelledby="received-requests-title"
                        className="mb-10"
                    >
                        <SectionHeading
                            count={incomingRequestCount}
                            description="Review developers who have asked to work on your open problems."
                            id="received-requests-title"
                            title="Received collaboration requests"
                        />

                        {ReceivedRequests.length === 0 ? (
                            <EmptyState
                                description="Requests from interested developers will appear here."
                                title="No received requests"
                            />
                        ) : (
                            <div className="space-y-4">
                                {ReceivedRequests.map((request) => (
                                    <article
                                        className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm"
                                        key={request.problem._id}
                                    >
                                        <div className="flex flex-col gap-3 border-b border-border bg-background/70 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                                            <div>
                                                <h3 className="font-semibold text-primary">
                                                    {request.problem.title}
                                                </h3>
                                                <p className="mt-1 text-sm text-secondary-text">
                                                    {request.requestingUsers.length}{" "}
                                                    {request.requestingUsers.length === 1
                                                        ? "developer is"
                                                        : "developers are"}{" "}
                                                    waiting for a response
                                                </p>
                                            </div>
                                            {request.problem.status && (
                                                <StatusBadge
                                                    status={request.problem.status}
                                                />
                                            )}
                                        </div>

                                        <div className="divide-y divide-border">
                                            {request.requestingUsers.map((user) => (
                                                <div
                                                    className="flex flex-col gap-4 px-4 py-4 sm:px-5 md:flex-row md:items-center md:justify-between"
                                                    key={user._id}
                                                >
                                                    <div className="min-w-0">
                                                        <p className="font-semibold text-primary">
                                                            {user.username}
                                                        </p>
                                                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-secondary-text">
                                                            <span>
                                                                GitHub:{" "}
                                                                <span className="font-medium text-primary">
                                                                    {user.githubUsername ||
                                                                        "Not connected"}
                                                                </span>
                                                            </span>
                                                            <span>
                                                                Reputation:{" "}
                                                                <span className="font-medium text-primary">
                                                                    {user.reputation ?? "—"}
                                                                </span>
                                                                <ReputationBadge
                                                                    compact
                                                                    reputation={user.reputation}
                                                                />
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <div className="flex flex-wrap gap-2">
                                                        <button
                                                            className={secondaryButtonClass}
                                                            onClick={() =>
                                                                navigate(`/profile/${user._id}`)
                                                            }
                                                            type="button"
                                                        >
                                                            View profile
                                                        </button>
                                                        <button
                                                            className={primaryButtonClass}
                                                            onClick={() =>
                                                                handleAccept(
                                                                    request.problem._id,
                                                                    user._id
                                                                )
                                                            }
                                                            type="button"
                                                        >
                                                            Accept
                                                        </button>
                                                        <button
                                                            className={dangerButtonClass}
                                                            onClick={() =>
                                                                handleReject(
                                                                    request.problem._id,
                                                                    user._id
                                                                )
                                                            }
                                                            type="button"
                                                        >
                                                            Reject
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}
                    </section>
                    )}

                    {selectedCategory === "open" && (
                    <section
                        aria-labelledby="open-problems-title"
                        className="mb-10"
                    >
                        <SectionHeading
                            count={MyOpenProblems.length}
                            description="Problems still open for collaboration."
                            id="open-problems-title"
                            title="Open problems"
                        />
                        {MyOpenProblems.length === 0 ? (
                            <EmptyState
                                description="Problems you post will be listed here while they are open."
                                title="No open problems"
                            />
                        ) : (
                            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                                {MyOpenProblems.map((problem) => (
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
                                        <p className="mt-3 line-clamp-4 flex-1 whitespace-pre-line text-sm leading-6 text-secondary-text">
                                            {problem.description}
                                        </p>
                                        {problem.tags && (
                                            <div className="mt-4">
                                                <TagList tags={problem.tags} />
                                            </div>
                                        )}
                                        {problem.githubRepository?.fullName && (
                                            <p className="mt-4 truncate border-t border-border pt-3 text-xs text-secondary-text">
                                                Repository:{" "}
                                                <span className="font-medium text-primary">
                                                    {problem.githubRepository.fullName}
                                                </span>
                                            </p>
                                        )}
                                        <button
                                            className={`${dangerButtonClass} mt-5 w-full`}
                                            onClick={() =>
                                                handleDelete(problem._id)
                                            }
                                            type="button"
                                        >
                                            Delete problem
                                        </button>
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
                            description="Continue working with accepted collaborators."
                            id="active-collaborations-title"
                            title="Active collaborations"
                        />
                        {ActiveSessions.length === 0 ? (
                            <EmptyState
                                description="Accepted collaborations will appear here."
                                title="No active collaborations"
                            />
                        ) : (
                            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                                {ActiveSessions.map((problem) => (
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
                                                Contributor
                                            </span>
                                            <ParticipantProfileLink
                                                label="Contributor"
                                                userId={problem.helperId}
                                            />
                                        </div>
                                        <button
                                            className={`${primaryButtonClass} mt-5 w-full`}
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
                            count={ResolvedProblems.length}
                            description="Review completed collaboration workspaces."
                            id="completed-collaborations-title"
                            title="Completed collaborations"
                        />
                        {ResolvedProblems.length === 0 ? (
                            <EmptyState
                                description="Completed problems will be available here for reference."
                                title="No completed collaborations"
                            />
                        ) : (
                            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                                {ResolvedProblems.map((problem) => (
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
                                                Contributor
                                            </span>
                                            <ParticipantProfileLink
                                                label="Contributor"
                                                userId={problem.helperId}
                                            />
                                        </div>
                                        <button
                                            className={`${secondaryButtonClass} mt-5 w-full`}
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

export default AskerDashBoard;
