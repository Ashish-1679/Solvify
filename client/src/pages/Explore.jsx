import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import api from "../services/api";
import ReputationBadge from "../components/ReputationBadge";
import {
    EmptyState,
    ErrorMessage,
    LoadingState,
    PageHeader,
    StatusBadge,
    TagList
} from "../components/PagePrimitives";

const primaryButtonClass =
    "inline-flex items-center justify-center rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClass =
    "inline-flex items-center justify-center rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60";

function Explore() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const githubAuthorizationFailed = searchParams.get("github") === "error";

    const [problemdata, setProblemData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [tag, setTag] = useState("");

    const [githubStatus, setGithubStatus] = useState(null);
    const [githubStatusLoading, setGithubStatusLoading] = useState(true);
    const [githubStatusError, setGithubStatusError] = useState("");

    const requestProblems = useCallback(
        (searchValue = "", tagValue = "") =>
            api.get("/problems/open", {
                params: {
                    search: searchValue.trim(),
                    tag: tagValue.trim()
                }
            }),
        []
    );

    const fetchData = async (searchValue = "", tagValue = "") => {
        try {
            const response = await requestProblems(searchValue, tagValue);
            setError("");
            setProblemData(response.data.problems);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to fetch problems"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let cancelled = false;

        const loadProblems = async () => {
            try {
                const response = await requestProblems();
                if (!cancelled) {
                    setProblemData(response.data.problems);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to fetch problems"
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        loadProblems();

        return () => {
            cancelled = true;
        };
    }, [requestProblems]);

    const handleSearch = (e) => {
        e.preventDefault();
        setLoading(true);
        setError("");
        fetchData(search, tag);
    };

    const handleClearFilters = () => {
        setSearch("");
        setTag("");
        setLoading(true);
        setError("");
        fetchData();
    };

    useEffect(() => {
        let cancelled = false;

        const fetchGitHubStatus = async () => {
            try {
                const response = await api.get("/github/status");
                if (!cancelled) {
                    setGithubStatus(response.data);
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

    const handleConnectGitHub = async () => {
        try {
            setGithubStatusError("");
            const response = await api.get("/github/connect");
            window.location.href = response.data.githubUrl;
        } catch (err) {
            setGithubStatusError(
                err.response?.data?.message ||
                "GitHub connection failed"
            );
            console.error("GitHub connection failed:", err);
        }
    };

    return (
        <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
            <PageHeader
                action={
                    <button
                        className={primaryButtonClass}
                        onClick={() => navigate("/create-problem")}
                        type="button"
                    >
                        Create a problem
                    </button>
                }
                description="Browse open engineering challenges and find a meaningful way to collaborate."
                eyebrow="Developer collaboration"
                title="Explore problems"
            />

            <section
                aria-labelledby="github-access-title"
                className="mb-8 rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5"
            >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                        <span
                            aria-hidden="true"
                            className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                                githubStatus?.githubConnected
                                    ? "bg-success"
                                    : "bg-slate-300"
                            }`}
                        />
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                <h2
                                    className="text-sm font-semibold text-primary"
                                    id="github-access-title"
                                >
                                    GitHub connection
                                </h2>
                                {githubStatusLoading ? (
                                    <span className="text-xs font-medium text-secondary-text">
                                        Checking status
                                    </span>
                                ) : githubStatus?.githubConnected ? (
                                    <span className="rounded-md border border-success/20 bg-success/10 px-2 py-1 text-xs font-semibold text-primary">
                                        Connected
                                    </span>
                                ) : githubStatus ? (
                                    <span className="rounded-md bg-background px-2 py-1 text-xs font-semibold text-secondary-text">
                                        Not connected
                                    </span>
                                ) : null}
                            </div>
                            <p className="mt-1 text-sm leading-6 text-secondary-text">
                                {githubStatusLoading
                                    ? "Checking your GitHub account connection."
                                    : githubStatus?.githubConnected
                                        ? `Connected as ${githubStatus.githubUsername || "your GitHub account"}.`
                                        : githubStatus
                                            ? "Connect your GitHub account to request or create collaborations."
                                            : "GitHub connection status is unavailable."}
                            </p>
                        </div>
                    </div>

                    {!githubStatusLoading &&
                        githubStatus &&
                        !githubStatus.githubConnected && (
                        <div className="flex shrink-0 flex-wrap gap-2 pl-5 lg:pl-0">
                            <button
                                className={secondaryButtonClass}
                                onClick={handleConnectGitHub}
                                type="button"
                            >
                                Connect GitHub
                            </button>
                        </div>
                    )}
                </div>

                {githubStatusError && (
                    <div className="mt-3 pl-5 lg:pl-0">
                        <ErrorMessage>{githubStatusError}</ErrorMessage>
                    </div>
                )}
                {githubAuthorizationFailed && (
                    <div className="mt-3 pl-5 lg:pl-0">
                        <ErrorMessage>
                            GitHub authorization was not completed. Please try again.
                        </ErrorMessage>
                    </div>
                )}
            </section>

            <section aria-labelledby="problem-discovery-title">
                <div className="mb-5">
                    <h2
                        className="text-xl font-semibold tracking-tight text-primary"
                        id="problem-discovery-title"
                    >
                        Open problems
                    </h2>
                    <p className="mt-1 text-sm leading-6 text-secondary-text">
                        Search by title or description, or narrow the list by tag.
                    </p>
                </div>

                <form
                    className="mb-6 grid gap-3 rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(180px,0.55fr)_auto_auto] lg:items-end"
                    onSubmit={handleSearch}
                >
                    <div>
                        <label
                            className="mb-2 block text-sm font-medium text-primary"
                            htmlFor="problem-search"
                        >
                            Search problems
                        </label>
                        <input
                            className="w-full rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm text-primary shadow-sm placeholder:text-secondary-text focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/10"
                            id="problem-search"
                            maxLength={100}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search title or description"
                            type="text"
                            value={search}
                        />
                    </div>
                    <div>
                        <label
                            className="mb-2 block text-sm font-medium text-primary"
                            htmlFor="problem-tag"
                        >
                            Filter by tag
                        </label>
                        <input
                            className="w-full rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm text-primary shadow-sm placeholder:text-secondary-text focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/10"
                            id="problem-tag"
                            maxLength={30}
                            onChange={(e) => setTag(e.target.value)}
                            placeholder="e.g. React"
                            type="text"
                            value={tag}
                        />
                    </div>
                    <button
                        className={primaryButtonClass}
                        disabled={loading}
                        type="submit"
                    >
                        {loading ? "Searching…" : "Search"}
                    </button>
                    <button
                        className={secondaryButtonClass}
                        disabled={loading}
                        onClick={handleClearFilters}
                        type="button"
                    >
                        Clear filters
                    </button>
                </form>

                {loading ? (
                    <LoadingState label="Loading open problems…" />
                ) : error ? (
                    <ErrorMessage>{error}</ErrorMessage>
                ) : problemdata.length === 0 ? (
                    <EmptyState
                        action={
                            (search || tag) && (
                                <button
                                    className={secondaryButtonClass}
                                    onClick={handleClearFilters}
                                    type="button"
                                >
                                    Clear filters
                                </button>
                            )
                        }
                        description={
                            search || tag
                                ? "Try a different search term or remove the tag filter."
                                : "There are no open problems to explore right now."
                        }
                        title={
                            search || tag
                                ? "No matching problems"
                                : "No open problems yet"
                        }
                    />
                ) : (
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {problemdata.map((problem) => (
                            <article
                                className="flex h-full flex-col rounded-xl border border-border bg-surface p-5 shadow-sm transition-colors hover:border-slate-300"
                                key={problem._id}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-secondary-text">
                                        Collaboration opportunity
                                    </p>
                                    {problem.status && (
                                        <StatusBadge status={problem.status} />
                                    )}
                                </div>
                                <h3 className="mt-4 text-lg font-semibold leading-6 text-primary">
                                    {problem.title}
                                </h3>
                                {problem.author?._id && problem.author?.username && (
                                    <p className="mt-2 text-sm text-secondary-text">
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
                                <p className="mt-2 line-clamp-4 flex-1 whitespace-pre-line text-sm leading-6 text-secondary-text">
                                    {problem.description}
                                </p>
                                <div className="mt-5">
                                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-secondary-text">
                                        Tags
                                    </p>
                                    <TagList tags={problem.tags} />
                                </div>
                                <div className="mt-5 border-t border-border pt-4">
                                    <button
                                        className={`${primaryButtonClass} w-full`}
                                        onClick={() =>
                                            navigate(`/problems/${problem._id}`)
                                        }
                                        type="button"
                                    >
                                        View details
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </main>
    );
}

export default Explore;
