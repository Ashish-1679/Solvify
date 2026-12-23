import { useState, useEffect } from "react";
import { Link, useParams, useNavigate, useSearchParams } from "react-router-dom";
import { STATUS, ACTIVE_STATUSES } from "../constants/problemStatus";
import api from "../services/api";
import ReputationBadge from "../components/ReputationBadge";
import {
    ErrorMessage,
    LoadingState,
    PageHeader,
    SectionHeading,
    StatusBadge,
    TagList
} from "../components/PagePrimitives";

const primaryButtonClass =
    "inline-flex w-full items-center justify-center rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClass =
    "inline-flex w-full items-center justify-center rounded-lg border border-border bg-surface px-4 py-3 text-sm font-semibold text-primary transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function ProblemDetails() {
    const [problemData, setProblemData] = useState({
        id: null,
        problem: null,
        isPending: false,
        isRejected: false,
        error: ""
    });
    const [requesting, setRequesting] = useState(false);
    const [githubConnected, setGithubConnected] = useState(null);
    const [githubStatusLoading, setGithubStatusLoading] = useState(true);
    const [githubStatusError, setGithubStatusError] = useState("");
    const [showConnectPrompt, setShowConnectPrompt] = useState(false);
    const [connectingGitHub, setConnectingGitHub] = useState(false);
    const [connectError, setConnectError] = useState("");

    const { id } = useParams();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const githubResult = searchParams.get("github");
    const currentUserId = localStorage.getItem("userId");
    const currentData = problemData.id === id ? problemData : null;
    const problem = currentData?.problem || null;
    const isPending = currentData?.isPending || false;
    const isRejected = currentData?.isRejected || false;
    const error = currentData?.error || "";

    const handleRequest = async () => {
        if (githubConnected === false) {
            setProblemData((current) =>
                current.id === id
                    ? { ...current, error: "" }
                    : current
            );
            setShowConnectPrompt(true);
            return;
        }

        try {
            setRequesting(true);
            setProblemData((current) =>
                current.id === id
                    ? { ...current, error: "" }
                    : current
            );

            await api.post(`/requests/send/${id}`);
            setProblemData((current) =>
                current.id === id
                    ? { ...current, isPending: true }
                    : current
            );
        } catch (err) {
            const message =
                err.response?.data?.message ||
                "Unable to send request";
            if (message.toLowerCase().includes("connect your github account")) {
                setGithubConnected(false);
                setShowConnectPrompt(true);
                return;
            }

            setProblemData((current) =>
                current.id === id
                    ? { ...current, error: message }
                    : current
            );
        } finally {
            setRequesting(false);
        }
    };

    const handleConnectGitHub = async () => {
        setConnectingGitHub(true);
        setConnectError("");

        try {
            const response = await api.get("/github/connect", {
                params: { returnTo: `/problems/${id}` }
            });

            if (response.data?.success !== true || !response.data.githubUrl) {
                setConnectError(
                    response.data?.message || "Unable to start GitHub authorization."
                );
                return;
            }

            window.location.assign(response.data.githubUrl);
        } catch (err) {
            setConnectError(
                err.response?.data?.message ||
                "Unable to start GitHub authorization."
            );
        } finally {
            setConnectingGitHub(false);
        }
    };

    useEffect(() => {
        let cancelled = false;

        const fetchData = async () => {
            try {
                const response = await api.get(`/problems/${id}`);

                if (cancelled) return;

                setProblemData({
                    id,
                    problem: response.data.problem,
                    isPending: response.data.problem.isPending,
                    isRejected: response.data.problem.isRejected,
                    error: ""
                });
            } catch (err) {
                if (!cancelled) {
                    setProblemData({
                        id,
                        problem: null,
                        isPending: false,
                        isRejected: false,
                        error: err.response?.data?.message || err.message
                    });
                }
            }
        };

        fetchData();

        return () => {
            cancelled = true;
        };
    }, [id]);

    useEffect(() => {
        let cancelled = false;

        const fetchGitHubStatus = async () => {
            try {
                const response = await api.get("/github/status");
                if (!cancelled) {
                    setGithubConnected(response.data.githubConnected);
                    setGithubStatusError("");
                }
            } catch (err) {
                if (!cancelled) {
                    setGithubStatusError(
                        err.response?.data?.message ||
                        "Unable to check GitHub connection"
                    );
                }
            } finally {
                if (!cancelled) {
                    setGithubStatusLoading(false);
                }
            }
        };

        fetchGitHubStatus();

        return () => {
            cancelled = true;
        };
    }, []);

    if (!problem) {
        return (
            <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
                <PageHeader
                    description="Problem information and collaboration status."
                    eyebrow="Problem details"
                    title="Problem overview"
                />
                {error ? (
                    <ErrorMessage>{error}</ErrorMessage>
                ) : (
                    <LoadingState label="Loading problem details…" />
                )}
            </main>
        );
    }

    const isAsker = String(problem.askerId) === currentUserId;
    const isHelper = String(problem.helperId) === currentUserId;
    const canOpenFixRoom =
        (isAsker || isHelper) &&
        (
            ACTIVE_STATUSES.includes(problem.status) ||
            problem.status === STATUS.COMPLETED
        );

    return (
        <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
            <PageHeader
                action={<StatusBadge status={problem.status} />}
                description="Review the challenge and its current collaboration state."
                eyebrow="Problem overview"
                title={problem.title}
            />

            {problem.author?._id && problem.author?.username && (
                <p className="mb-6 text-sm text-secondary-text">
                    Posted by{" "}
                    <Link
                        className="font-medium text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                        to={`/profile/${problem.author._id}`}
                    >
                        {problem.author.username}
                    </Link>
                    {problem.author.reputation !== undefined &&
                        problem.author.reputation !== null && (
                            <>
                                <span>
                                    {" · Reputation: "}
                                    {problem.author.reputation}
                                </span>
                                <ReputationBadge
                                    compact
                                    reputation={problem.author.reputation}
                                />
                            </>
                        )}
                </p>
            )}

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.75fr)] lg:gap-8">
                <article className="rounded-xl border border-border bg-surface p-5 shadow-sm sm:p-7">
                    <SectionHeading title="Problem description" />
                    <p className="whitespace-pre-line text-sm leading-7 text-secondary-text sm:text-base">
                        {problem.description}
                    </p>

                    <div className="mt-7 border-t border-border pt-5">
                        <SectionHeading title="Tags" />
                        <TagList tags={problem.tags} />
                    </div>
                </article>

                <aside className="rounded-xl border border-border bg-surface p-5 shadow-sm sm:p-6">
                    <p className="text-xs font-semibold uppercase tracking-wide text-accent">
                        Collaboration
                    </p>
                    <h2 className="mt-2 text-lg font-semibold tracking-tight text-primary">
                        Collaboration actions
                    </h2>

                    {error && (
                        <div className="mt-4">
                            <ErrorMessage>{error}</ErrorMessage>
                        </div>
                    )}

                    {githubResult === "connected" && (
                        <p
                            className="mt-4 rounded-lg border border-success/25 bg-success/10 px-3.5 py-3 text-sm leading-6 text-primary"
                            role="status"
                        >
                            GitHub is connected. You can now request to contribute.
                        </p>
                    )}
                    {githubResult === "error" && (
                        <p
                            className="mt-4 rounded-lg border border-error/20 bg-error/5 px-3.5 py-3 text-sm leading-6 text-error"
                            role="alert"
                        >
                            GitHub authorization was not completed. Please try again.
                        </p>
                    )}
                    {githubStatusError && (
                        <div className="mt-4">
                            <ErrorMessage>{githubStatusError}</ErrorMessage>
                        </div>
                    )}

                    {!isAsker && problem.status === STATUS.OPEN && (
                        <div className="mt-5 border-t border-border pt-5">
                            <p className="text-sm leading-6 text-secondary-text">
                                Interested in working on this challenge? Send a request to collaborate.
                            </p>
                            <button
                                className={`${primaryButtonClass} mt-4`}
                                disabled={
                                    isPending ||
                                    isRejected ||
                                    requesting ||
                                    githubStatusLoading
                                }
                                onClick={handleRequest}
                                type="button"
                            >
                                {githubStatusLoading
                                    ? "Checking GitHub connection…"
                                    : isRejected
                                        ? "Request rejected"
                                        : isPending
                                            ? "Request pending"
                                            : requesting
                                                ? "Sending request…"
                                                : "Request to Contribute"}
                            </button>
                            {showConnectPrompt && (
                                <div className="mt-4 rounded-lg border border-accent/20 bg-accent/5 p-4">
                                    <p className="text-sm leading-6 text-primary">
                                        Connect your GitHub account before requesting to solve this problem.
                                    </p>
                                    <button
                                        className={`${secondaryButtonClass} mt-3`}
                                        disabled={connectingGitHub}
                                        onClick={handleConnectGitHub}
                                        type="button"
                                    >
                                        {connectingGitHub
                                            ? "Connecting to GitHub…"
                                            : "Connect GitHub"}
                                    </button>
                                    {connectError && (
                                        <div className="mt-3">
                                            <ErrorMessage>{connectError}</ErrorMessage>
                                        </div>
                                    )}
                                </div>
                            )}
                            {isPending && (
                                <p className="mt-3 rounded-lg border border-warning/25 bg-warning/10 px-3 py-2 text-sm text-primary">
                                    Your request is awaiting a response.
                                </p>
                            )}
                            {isRejected && (
                                <p className="mt-3 rounded-lg border border-error/20 bg-error/5 px-3 py-2 text-sm text-error">
                                    Your request was rejected.
                                </p>
                            )}
                        </div>
                    )}

                    {ACTIVE_STATUSES.includes(problem.status) && (
                        <p className="mt-5 rounded-lg border border-success/25 bg-success/10 px-3.5 py-3 text-sm leading-6 text-primary">
                            A contributor has been accepted and collaboration is underway.
                        </p>
                    )}

                    {problem.status === STATUS.COMPLETED && (
                        <p className="mt-5 rounded-lg border border-success/25 bg-success/10 px-3.5 py-3 text-sm leading-6 text-primary">
                            This problem has been completed.
                        </p>
                    )}

                    {canOpenFixRoom && (
                        <button
                            className={`${secondaryButtonClass} mt-5`}
                            onClick={() =>
                                navigate(`/fix-room/${problem._id}`)
                            }
                            type="button"
                        >
                            {problem.status === STATUS.COMPLETED
                                ? "View Fix Room"
                                : "Open Fix Room"}
                        </button>
                    )}
                </aside>
            </div>
        </main>
    );
}

export default ProblemDetails;
