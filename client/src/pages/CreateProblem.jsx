import { useCallback, useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import api from "../services/api";
import {
    ErrorMessage,
    LoadingState,
    PageHeader
} from "../components/PagePrimitives";
import { getGitHubRepositorySettingsUrl } from "../utils/githubUrls";

const primaryButtonClass =
    "inline-flex items-center justify-center rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60";

const fieldClass =
    "w-full rounded-lg border border-border bg-surface px-3.5 py-3 text-sm text-primary shadow-sm transition placeholder:text-secondary-text focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/10";

const secondaryButtonClass =
    "inline-flex items-center justify-center rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60";

const draftStorageKey = "solvify:create-problem-draft";
const appReturnStorageKey = "solvify:github-app-return-path";

const workflowSteps = [
    "Describe the challenge and add useful tags.",
    "Grant access only to the repository you plan to use.",
    "Review requests and collaborate toward a pull request."
];

const readProblemDraft = () => {
    const storedDraft = sessionStorage.getItem(draftStorageKey);
    if (!storedDraft) {
        return { title: "", description: "", tags: "", repositoryUrl: "" };
    }

    const parsedDraft = JSON.parse(storedDraft);
    return {
        title: typeof parsedDraft.title === "string" ? parsedDraft.title : "",
        description:
            typeof parsedDraft.description === "string"
                ? parsedDraft.description
                : "",
        tags: typeof parsedDraft.tags === "string" ? parsedDraft.tags : "",
        repositoryUrl:
            typeof parsedDraft.repositoryUrl === "string"
                ? parsedDraft.repositoryUrl
                : ""
    };
};

const parseGitHubRepositoryUrl = (value) => {
    let url;

    try {
        url = new URL(value.trim());
    } catch {
        return null;
    }

    if (
        url.protocol !== "https:" ||
        url.hostname !== "github.com" ||
        url.port ||
        url.username ||
        url.password ||
        url.search ||
        url.hash
    ) {
        return null;
    }

    const match = /^\/([^/]+)\/([^/]+)\/?$/.exec(url.pathname);
    if (!match) return null;

    const owner = match[1];
    const repository = match[2].replace(/\.git$/i, "");
    if (
        !/^[A-Za-z0-9_.-]+$/.test(owner) ||
        !/^[A-Za-z0-9_.-]+$/.test(repository)
    ) {
        return null;
    }

    return `${owner}/${repository}`;
};

function CreateProblem() {
    const [draft, setDraft] = useState(readProblemDraft);
    const [githubStatus, setGithubStatus] = useState(null);
    const [githubStatusLoading, setGithubStatusLoading] = useState(true);
    const [githubStatusError, setGithubStatusError] = useState("");
    const [githubStatusRetry, setGithubStatusRetry] = useState(0);
    const [installations, setInstallations] = useState([]);
    const [installationsLoading, setInstallationsLoading] = useState(true);
    const [installationsError, setInstallationsError] = useState("");
    const [repositories, setRepositories] = useState([]);
    const [repositoriesLoading, setRepositoriesLoading] = useState(true);
    const [repositoriesError, setRepositoriesError] = useState("");
    const [connectingGitHub, setConnectingGitHub] = useState(false);
    const [installingApp, setInstallingApp] = useState(false);
    const [actionError, setActionError] = useState("");
    const [formError, setFormError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const submitLockRef = useRef(false);
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const githubResult = searchParams.get("github");

    const refreshRepositoryAccess = useCallback(async (isCancelled = () => false) => {
        if (isCancelled()) return;

        setInstallationsLoading(true);
        setRepositoriesLoading(true);
        setInstallationsError("");
        setRepositoriesError("");

        const [installationResult, repositoryResult] = await Promise.allSettled([
            api.get("/github/installations"),
            api.get("/github/repositories")
        ]);

        if (isCancelled()) return;

        if (
            installationResult.status === "fulfilled" &&
            installationResult.value.data?.success === true &&
            Array.isArray(installationResult.value.data.installations)
        ) {
            setInstallations(installationResult.value.data.installations);
        } else {
            setInstallations([]);
            setInstallationsError(
                installationResult.status === "rejected"
                    ? installationResult.reason?.response?.data?.message ||
                        "Unable to check GitHub App installation"
                    : installationResult.value.data?.message ||
                        "Unable to check GitHub App installation"
            );
        }

        if (
            repositoryResult.status === "fulfilled" &&
            repositoryResult.value.data?.success === true &&
            Array.isArray(repositoryResult.value.data.repositories)
        ) {
            setRepositories(repositoryResult.value.data.repositories);
        } else {
            setRepositories([]);
            setRepositoriesError(
                repositoryResult.status === "rejected"
                    ? repositoryResult.reason?.response?.data?.message ||
                        "Unable to fetch repositories"
                    : repositoryResult.value.data?.message ||
                        "Unable to fetch repositories"
            );
        }

        setInstallationsLoading(false);
        setRepositoriesLoading(false);
    }, []);

    useEffect(() => {
        let cancelled = false;

        const loadGitHubAccess = async () => {
            try {
                const response = await api.get("/github/status");
                if (cancelled) return;

                if (response.data?.success !== true) {
                    throw new Error(
                        response.data?.message ||
                        "Unable to check GitHub connection"
                    );
                }

                setGithubStatus(response.data);
                setGithubStatusError("");

                if (response.data.githubConnected) {
                    await refreshRepositoryAccess(() => cancelled);
                } else {
                    setInstallations([]);
                    setRepositories([]);
                    setInstallationsLoading(false);
                    setRepositoriesLoading(false);
                }
            } catch (err) {
                if (!cancelled) {
                    setGithubStatus(null);
                    setGithubStatusError(
                        err.response?.data?.message ||
                        err.message ||
                        "Unable to check GitHub connection"
                    );
                    setInstallationsLoading(false);
                    setRepositoriesLoading(false);
                }
            } finally {
                if (!cancelled) {
                    setGithubStatusLoading(false);
                }
            }
        };

        loadGitHubAccess();

        return () => {
            cancelled = true;
        };
    }, [githubStatusRetry, refreshRepositoryAccess]);

    const eligibleInstallations = installations.filter(
        (installation) => installation.accountType === "User"
    );
    const hasEligibleInstallation = eligibleInstallations.length > 0;
    const normalizedRepositoryUrl = parseGitHubRepositoryUrl(draft.repositoryUrl);
    const authorizedRepository = normalizedRepositoryUrl
        ? repositories.find(
            (repository) =>
                typeof repository.fullName === "string" &&
                repository.fullName.toLowerCase() ===
                normalizedRepositoryUrl.toLowerCase()
        )
        : null;
    const branchProtectionSettingsUrl =
        getGitHubRepositorySettingsUrl(authorizedRepository, "branches");

    useEffect(() => {
        if (!successMessage) return undefined;

        const redirectTimer = window.setTimeout(
        () => navigate("/dashboard/asker"),
        1800
        );

        return () => window.clearTimeout(redirectTimer);
    }, [navigate, successMessage]);

    const saveDraft = () => {
        sessionStorage.setItem(draftStorageKey, JSON.stringify(draft));
    };

    const updateDraft = (field, value) => {
        setDraft((current) => ({ ...current, [field]: value }));
        setFormError("");
    };

    const handleRefreshRepositoryAccess = () => {
        refreshRepositoryAccess();
    };

    const handleConnectGitHub = async () => {
        setConnectingGitHub(true);
        setActionError("");

        try {
            saveDraft();
            const response = await api.get("/github/connect", {
                params: { returnTo: "/create-problem" }
            });

            if (response.data?.success !== true || !response.data.githubUrl) {
                setActionError(
                    response.data?.message || "Unable to start GitHub connection."
                );
                return;
            }

            window.location.assign(response.data.githubUrl);
        } catch (err) {
            setActionError(
                err.response?.data?.message ||
                "Unable to start GitHub connection."
            );
        } finally {
            setConnectingGitHub(false);
        }
    };

    const handleInstallGitHubApp = async () => {
        setInstallingApp(true);
        setActionError("");

        try {
            saveDraft();
            const response = await api.get("/github/install");

            if (
                response.data?.success !== true ||
                !response.data.installationUrl
            ) {
                setActionError(
                    response.data?.message ||
                    "Unable to initiate GitHub App installation."
                );
                return;
            }

            sessionStorage.setItem(appReturnStorageKey, "/create-problem");
            window.location.assign(response.data.installationUrl);
        } catch (err) {
            setActionError(
                err.response?.data?.message ||
                "Unable to initiate GitHub App installation."
            );
        } finally {
            setInstallingApp(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError("");

        if (submitLockRef.current) return;

        if (!githubStatus?.githubConnected) {
            setFormError("Connect your GitHub account before creating a problem.");
            return;
        }

        if (!authorizedRepository) {
            setFormError("Enter a repository URL that you have authorized for Solvify.");
            return;
        }

        submitLockRef.current = true;
        setIsSubmitting(true);

        try {
            const response = await api.post("/problems", {
                title: draft.title,
                description: draft.description,
                tags: draft.tags,
                repositoryId: authorizedRepository.repositoryId,
                installationId: authorizedRepository.installationId
            });

            if (response.data?.success !== true) {
                throw new Error(
                    response.data?.message || "Unable to create problem"
                );
            }

            sessionStorage.removeItem(draftStorageKey);
            setDraft({ title: "", description: "", tags: "", repositoryUrl: "" });
            setFormError("");
            setSuccessMessage(
                "Problem created successfully. Redirecting to your Owner Dashboard…"
            );
        } catch (err) {
            submitLockRef.current = false;
            setFormError(
                err.response?.data?.message ||
                err.message ||
                "Unable to create problem"
            );
        } finally {
            setIsSubmitting(false);
        }
    };
    return (
        <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
            <PageHeader
                description="Share a concrete engineering challenge so another developer can understand the context and decide how to help."
                eyebrow="Start a collaboration"
                title="Create a problem"
            />

            <section
                aria-labelledby="github-account-title"
                className="mb-6 rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5"
            >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-3">
                            <h2
                                className="text-sm font-semibold text-primary"
                                id="github-account-title"
                            >
                                GitHub account
                            </h2>
                            {githubStatus?.githubConnected && (
                                <span className="rounded-md border border-success/20 bg-success/10 px-2 py-1 text-xs font-semibold text-primary">
                                    Connected
                                </span>
                            )}
                        </div>
                        <p className="mt-1 text-sm leading-6 text-secondary-text">
                            {githubStatusLoading
                                ? "Checking your GitHub connection…"
                                : githubStatus?.githubConnected
                                    ? `Connected as ${githubStatus.githubUsername || "your GitHub account"}.`
                                    : githubStatus
                                        ? "Connect your GitHub account to attach an authorized repository to this problem."
                                        : "GitHub connection status is unavailable."}
                        </p>
                    </div>
                    {!githubStatusLoading && githubStatus && !githubStatus.githubConnected && (
                        <button
                            className={secondaryButtonClass}
                            disabled={connectingGitHub}
                            onClick={handleConnectGitHub}
                            type="button"
                        >
                            {connectingGitHub ? "Connecting…" : "Connect GitHub"}
                        </button>
                    )}
                </div>
                {githubStatusError && (
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                        <div className="min-w-0 flex-1">
                            <ErrorMessage>{githubStatusError}</ErrorMessage>
                        </div>
                        <button
                            className={secondaryButtonClass}
                            disabled={githubStatusLoading}
                            onClick={() => {
                                setGithubStatusLoading(true);
                                setGithubStatusError("");
                                setGithubStatusRetry((current) => current + 1);
                            }}
                            type="button"
                        >
                            Retry connection check
                        </button>
                    </div>
                )}
                {githubResult === "connected" && githubStatus?.githubConnected && (
                    <p
                        className="mt-3 rounded-lg border border-success/25 bg-success/10 px-3.5 py-3 text-sm text-primary"
                        role="status"
                    >
                        GitHub account connected. Continue with the repository you want to use.
                    </p>
                )}
                {githubResult === "error" && (
                    <div className="mt-3">
                        <ErrorMessage>
                            GitHub authorization was not completed. Please try again.
                        </ErrorMessage>
                    </div>
                )}
                {actionError && (
                    <div className="mt-3">
                        <ErrorMessage>{actionError}</ErrorMessage>
                    </div>
                )}
            </section>

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.75fr)] lg:gap-8">
                <section
                    aria-labelledby="problem-form-title"
                    className="rounded-xl border border-border bg-surface p-5 shadow-sm sm:p-7"
                >
                    <div className="mb-6">
                        <h2
                            className="text-lg font-semibold text-primary"
                            id="problem-form-title"
                        >
                            Problem details
                        </h2>
                        <p className="mt-1 text-sm leading-6 text-secondary-text">
                            Be specific about what is not working and what context a collaborator needs.
                        </p>
                    </div>

                    {successMessage && (
                        <p
                            className="mb-5 rounded-lg border border-success/25 bg-success/10 px-4 py-3 text-sm leading-6 text-primary"
                            role="status"
                        >
                            {successMessage}
                        </p>
                    )}

                    <form
                        aria-busy={isSubmitting}
                        className="space-y-5"
                        onSubmit={handleSubmit}
                    >
                        <div>
                            <label
                                className="mb-2 block text-sm font-medium text-primary"
                                htmlFor="problem-title"
                            >
                                Title
                            </label>
                            <input
                                className={fieldClass}
                                id="problem-title"
                                onChange={(e) => updateDraft("title", e.target.value)}
                                placeholder="Summarize the problem"
                                required
                                type="text"
                                value={draft.title}
                            />
                        </div>

                        <div>
                            <label
                                className="mb-2 block text-sm font-medium text-primary"
                                htmlFor="problem-description"
                            >
                                Description
                            </label>
                            <textarea
                                className={`${fieldClass} min-h-44 resize-y leading-6`}
                                id="problem-description"
                                onChange={(e) =>
                                    updateDraft("description", e.target.value)
                                }
                                placeholder="Explain the current behavior, relevant context, and what you have tried."
                                required
                                rows={7}
                                value={draft.description}
                            />
                        </div>

                        <div>
                            <label
                                className="mb-2 block text-sm font-medium text-primary"
                                htmlFor="problem-tags"
                            >
                                Tags
                            </label>
                            <input
                                className={fieldClass}
                                id="problem-tags"
                                onChange={(e) => updateDraft("tags", e.target.value)}
                                placeholder="For example: React, API, testing"
                                type="text"
                                value={draft.tags}
                            />
                            <p className="mt-2 text-xs leading-5 text-secondary-text">
                                Add the technologies or areas that best describe the challenge.
                            </p>
                        </div>

                        <div>
                            <label
                                className="mb-2 block text-sm font-medium text-primary"
                                htmlFor="problem-repository"
                            >
                                GitHub repository
                            </label>
                            <p
                                className="mb-3 text-sm leading-6 text-secondary-text"
                                id="repository-help"
                            >
                                Enter a GitHub repository URL. Solvify will match it against repositories you have authorized.
                            </p>
                            <input
                                aria-describedby="repository-help"
                                className={fieldClass}
                                id="problem-repository"
                                onChange={(e) =>
                                    updateDraft("repositoryUrl", e.target.value)
                                }
                                placeholder="https://github.com/owner/repository"
                                required
                                type="url"
                                value={draft.repositoryUrl}
                            />

                            {repositoriesLoading && githubStatus?.githubConnected && (
                                <div className="mt-3">
                                    <LoadingState label="Checking authorized repositories…" />
                                </div>
                            )}

                            {draft.repositoryUrl.trim() && !normalizedRepositoryUrl && (
                                <div className="mt-3">
                                    <ErrorMessage>
                                        Enter a valid GitHub repository URL, such as https://github.com/owner/repository.
                                    </ErrorMessage>
                                </div>
                            )}

                            {normalizedRepositoryUrl &&
                                authorizedRepository &&
                                !repositoriesLoading && (
                                    <p
                                        className="mt-3 rounded-lg border border-success/25 bg-success/10 px-3.5 py-3 text-sm text-primary"
                                        role="status"
                                    >
                                        Authorized repository: {authorizedRepository.fullName}
                                    </p>
                                )}

                            {normalizedRepositoryUrl &&
                                !authorizedRepository &&
                                !repositoriesLoading &&
                                (!repositoriesError || !hasEligibleInstallation) &&
                                githubStatus?.githubConnected &&
                                !installationsLoading &&
                                !installationsError && (
                                    <div className="mt-3 rounded-lg border border-warning/25 bg-warning/10 px-4 py-3">
                                        <p className="text-sm leading-6 text-primary">
                                            {hasEligibleInstallation
                                                ? "This repository is not currently accessible to Solvify. Grant access only to the repository you intend to use."
                                                : "Solvify App is not installed yet. Install it and authorize only the repository needed for this problem."}
                                        </p>
                                        <button
                                            className={`${secondaryButtonClass} mt-3`}
                                            disabled={installingApp}
                                            onClick={handleInstallGitHubApp}
                                            type="button"
                                        >
                                            {installingApp
                                                ? "Opening GitHub…"
                                                : hasEligibleInstallation
                                                    ? "Configure Repository Access"
                                                    : "Install Solvify App"}
                                        </button>
                                    </div>
                                )}

                            {githubStatus?.githubConnected &&
                                !normalizedRepositoryUrl &&
                                !installationsLoading &&
                                !installationsError &&
                                !hasEligibleInstallation && (
                                    <div className="mt-3 rounded-lg border border-warning/25 bg-warning/10 px-4 py-3">
                                        <p className="text-sm leading-6 text-primary">
                                            Solvify App is not installed on a supported personal GitHub account. Install it and authorize only the repository needed for this problem.
                                        </p>
                                        <button
                                            className={`${secondaryButtonClass} mt-3`}
                                            disabled={installingApp}
                                            onClick={handleInstallGitHubApp}
                                            type="button"
                                        >
                                            {installingApp
                                                ? "Opening GitHub…"
                                                : "Install Solvify App"}
                                        </button>
                                    </div>
                                )}

                            {githubStatus?.githubConnected &&
                                hasEligibleInstallation &&
                                !installationsLoading &&
                                !installationsError &&
                                repositories.length === 0 &&
                                !repositoriesLoading &&
                                !repositoriesError &&
                                !draft.repositoryUrl.trim() && (
                                    <div className="mt-3 rounded-lg border border-warning/25 bg-warning/10 px-4 py-3">
                                        <p className="text-sm leading-6 text-primary">
                                            The app is installed, but no repositories are accessible yet. Configure access for the repository you want to use.
                                        </p>
                                        <button
                                            className={`${secondaryButtonClass} mt-3`}
                                            disabled={installingApp}
                                            onClick={handleInstallGitHubApp}
                                            type="button"
                                        >
                                            {installingApp
                                                ? "Opening GitHub…"
                                                : "Configure Repository Access"}
                                        </button>
                                    </div>
                                )}

                            {installationsError && (
                                <div className="mt-3 flex flex-wrap items-center gap-3">
                                    <div className="min-w-0 flex-1">
                                        <ErrorMessage>{installationsError}</ErrorMessage>
                                    </div>
                                    <button
                                        className={secondaryButtonClass}
                                        disabled={installationsLoading}
                                        onClick={handleRefreshRepositoryAccess}
                                        type="button"
                                    >
                                        Retry installation check
                                    </button>
                                </div>
                            )}

                            {repositoriesError && (
                                <div className="mt-3 flex flex-wrap items-center gap-3">
                                    <div className="min-w-0 flex-1">
                                        <ErrorMessage>{repositoriesError}</ErrorMessage>
                                    </div>
                                    <button
                                        className={secondaryButtonClass}
                                        disabled={repositoriesLoading}
                                        onClick={handleRefreshRepositoryAccess}
                                        type="button"
                                    >
                                        Retry repository access
                                    </button>
                                </div>
                            )}
                        </div>

                        <section
                            aria-labelledby="branch-protection-title"
                            className="rounded-lg border border-accent/20 bg-accent/5 p-4"
                        >
                            <h3
                                className="font-semibold text-primary"
                                id="branch-protection-title"
                            >
                                Protect your repository before collaborating
                            </h3>
                            <p className="mt-2 text-sm leading-6 text-secondary-text">
                                Solvify grants your selected developer write access to your repository so they can create branches, push changes and submit pull requests. Before granting access, we strongly recommend protecting your default branch to prevent developers from directly modifying or merging changes without your permission.
                            </p>
                            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-6 text-secondary-text">
                                <li>Require pull requests before changes can enter the default branch.</li>
                                <li>Require appropriate owner or code-owner approval before merging.</li>
                                <li>Restrict updates and bypass permissions so only authorized users can merge into the protected branch.</li>
                            </ul>
                            <p className="mt-3 text-sm leading-6 text-secondary-text">
                                Requiring approval alone does not necessarily prevent a contributor from merging an approved pull request.
                            </p>
                            <p className="mt-2 text-sm leading-6 text-secondary-text">
                                GitHub supports branch protection for public repositories on its Free plan. Private repositories may require a paid GitHub plan.
                            </p>
                            {branchProtectionSettingsUrl ? (
                                <a
                                    className={`${secondaryButtonClass} mt-4`}
                                    href={branchProtectionSettingsUrl}
                                    rel="noopener noreferrer"
                                    target="_blank"
                                >
                                    Configure Branch Protection
                                </a>
                            ) : (
                                <p className="mt-3 text-xs leading-5 text-secondary-text">
                                    Select a repository that Solvify has verified to open its branch protection settings.
                                </p>
                            )}
                        </section>

                        {formError && <ErrorMessage>{formError}</ErrorMessage>}

                        <div className="border-t border-border pt-5">
                            <button
                                className={`${primaryButtonClass} w-full sm:w-auto`}
                                disabled={
                                    githubStatusLoading ||
                                    !githubStatus?.githubConnected ||
                                    repositoriesLoading ||
                                    isSubmitting ||
                                    Boolean(successMessage) ||
                                    !authorizedRepository
                                }
                                type="submit"
                            >
                                {isSubmitting ? "Creating problem…" : "Create problem"}
                            </button>
                        </div>
                    </form>
                </section>

                <aside className="rounded-xl border border-border bg-surface p-5 shadow-sm sm:p-6">
                    <p className="text-xs font-semibold uppercase tracking-wide text-accent">
                        A clear starting point
                    </p>
                    <h2 className="mt-2 text-lg font-semibold tracking-tight text-primary">
                        Set up a useful collaboration
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-secondary-text">
                        Good context helps developers understand the work before requesting to join.
                    </p>
                    <ol className="mt-5 space-y-4">
                        {workflowSteps.map((step, index) => (
                            <li className="flex gap-3" key={step}>
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-background text-xs font-semibold text-secondary-text">
                                    {index + 1}
                                </span>
                                <p className="pt-0.5 text-sm leading-6 text-primary">
                                    {step}
                                </p>
                            </li>
                        ))}
                    </ol>
                </aside>
            </div>
        </main>
    );
}

export default CreateProblem;
