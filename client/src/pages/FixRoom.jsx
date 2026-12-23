import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import { connectSocket, disconnectSocket } from "../services/socket";
import { STATUS, ACTIVE_STATUSES } from "../constants/problemStatus";
import api from "../services/api";
import {
    EmptyState,
    ErrorMessage,
    LoadingState,
    PageHeader,
    SectionHeading,
    StatusBadge
} from "../components/PagePrimitives";
import {
    getGitHubRepositorySettingsUrl,
    getValidatedGitHubInvitationUrl
} from "../utils/githubUrls";
import ParticipantProfileLink from "../components/ParticipantProfileLink";

const collaborationSteps = [
    {
        status: STATUS.IN_DISCUSSION,
        title: "Discussion",
        description: "Align on the problem"
    },
    {
        status: STATUS.ACTIVE_CODING,
        title: "Repository access and coding",
        description: "Work in the shared repository"
    },
    {
        status: STATUS.PR_SUBMITTED,
        title: "Pull request review",
        description: "Review and merge the change"
    },
    {
        status: STATUS.COMPLETED,
        title: "Completed",
        description: "Collaboration finished"
    }
];

const primaryButtonClass =
    "inline-flex items-center justify-center rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClass =
    "inline-flex items-center justify-center rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60";

function formatMessageTimestamp(value) {
    if (!value) return null;

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;

    return date.toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short"
    });
}

function FixRoom() {
    const { id } = useParams();

    return <FixRoomWorkspace key={id} id={id} />;
}

function FixRoomWorkspace({ id }) {
    const socketRef = useRef(null);
    const [mergeLoading, setMergeLoading] = useState(false);

    const [cleanupLoading, setCleanupLoading] = useState(false);
    const [problem, setProblem] = useState(null);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState("");
    const [roomJoined, setRoomJoined] = useState(false);
    const [error, setError] = useState("");

    // Phase 4
    const [accessLoading, setAccessLoading] = useState(false);

    // Phase 5
    const [prUrl, setPrUrl] = useState("");
    const [prLoading, setPrLoading] = useState(false);

    const currentUserId = localStorage.getItem("userId");

    const isAsker =
        String(problem?.askerId) === String(currentUserId);

    const isHelper =
        String(problem?.helperId) === String(currentUserId);

    const invitationSent =
        Boolean(problem?.githubAccess?.invitationId);
    const invitationUrl = getValidatedGitHubInvitationUrl(
        problem?.githubAccess?.invitationUrl,
        problem?.githubRepository,
        problem?.githubAccess?.invitationId
    );
    const repositoryAccessSettingsUrl =
        getGitHubRepositorySettingsUrl(problem?.githubRepository, "access");

    const canChat = ACTIVE_STATUSES.includes(problem?.status) &&
        problem?.status !== STATUS.COMPLETED;

    const currentStepIndex = collaborationSteps.findIndex(
        step => step.status === problem?.status
    );

    // Socket connection
    useEffect(() => {
        const socket = connectSocket();
        socketRef.current = socket;

        const joinRoom = () => {
            socket.emit("joinRoom", id);
        };

        socket.on("connect", joinRoom);

        socket.on("connect_error", err => {
            setError(err.message);
        });

        socket.on("RoomJoined", () => {
            setRoomJoined(true);
            setError("");
        });

        socket.on("errorMessage", message => {
            setError(message);
        });

        socket.on("disconnect", () => {
            setRoomJoined(false);
        });

        socket.on("newMessage", message => {
            setMessages(prevMessages => {

                if (
                    prevMessages.some(
                        msg => msg._id === message._id
                    )
                ) {
                    return prevMessages;
                }

                return [...prevMessages, message];
            });
        });

        if (socket.connected) {
            joinRoom();
        }

        return () => {
            socket.off("connect");
            socket.off("connect_error");
            socket.off("RoomJoined");
            socket.off("errorMessage");
            socket.off("newMessage");
            socket.off("disconnect");

            socketRef.current = null;
            disconnectSocket();
        };

    }, [id]);

    // Fetch message history
    useEffect(() => {

        if (!roomJoined) return;

        let cancelled = false;

        const fetchMessages = async () => {
            try {
                const response = await api.get(
                    `/chat/${id}/messages`
                );

                if (cancelled) return;

                setMessages(prevMessages => {

                    const history = response.data.messages;

                    const latestMessages = prevMessages.filter(
                        msg => !history.some(
                            item => item._id === msg._id
                        )
                    );

                    return [...history, ...latestMessages];
                });

                await api.patch(`/chat/${id}/read`);

            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.response?.data?.message ||
                        err.message
                    );
                }
            }
        };

        fetchMessages();

        return () => {
            cancelled = true;
        };

    }, [id, roomJoined]);

    // Fetch initial problem details
    useEffect(() => {

        let cancelled = false;

        const loadProblem = async () => {
            try {
                const response = await api.get(
                    `/problems/${id}`
                );

                if (!cancelled) {
                    setProblem(response.data.problem);
                }

            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.response?.data?.message ||
                        err.message
                    );
                }
            }
        };

        loadProblem();

        return () => {
            cancelled = true;
        };

    }, [id]);

    // Refresh problem details
    const fetchProblem = async () => {

        const response = await api.get(`/problems/${id}`);

        setProblem(response.data.problem);
    };

    const handleRefreshStatus = async () => {
        try {
            setError("");
            await fetchProblem();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to refresh problem"
            );
        }
    };

    // Phase 4: Grant repository access
    const handleGrantAccess = async () => {

        try {
            setAccessLoading(true);
            setError("");

            const response = await api.post(
                `/problems/${id}/grant-access`
            );

            await fetchProblem();

            alert(response.data.message);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to grant repository access"
            );

        } finally {
            setAccessLoading(false);
        }
    };

    // Phase 4: Verify repository access
    const handleVerifyAccess = async () => {

        try {
            setAccessLoading(true);
            setError("");

            const response = await api.post(
                `/problems/${id}/verify-access`
            );

            await fetchProblem();

            alert(response.data.message);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to verify repository access"
            );

        } finally {
            setAccessLoading(false);
        }
    };

    // Phase 5: Submit pull request
    const handleSubmitPR = async () => {

        if (!prUrl.trim()) {
            setError("Enter a pull request URL");
            return;
        }

        try {
            setPrLoading(true);
            setError("");

            const response = await api.post(
                `/problems/${id}/submit-pr`,
                {
                    prUrl: prUrl.trim()
                }
            );

            setProblem(response.data.problem);
            setPrUrl("");

            alert(response.data.message);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to submit pull request"
            );

        } finally {
            setPrLoading(false);
        }
    };

    // Send message
    const handleSendMessage = () => {

        if (!canChat || !roomJoined) return;

        if (!newMessage.trim()) return;

        if (!socketRef.current?.connected) return;

        socketRef.current.emit("sendMessage", {
            problemId: id,
            content: newMessage
        });

        setNewMessage("");
    };
    // Phase 6: Manual merge verification
    const handleVerifyMerge = async () => {
        try {
            setMergeLoading(true);
            setError("");
            const response = await api.post(`/problems/${id}/verify-merge`);
            setProblem(response.data.problem);
            alert(response.data.message);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to verify PR merge");
        } finally {
            setMergeLoading(false);
        }
    };

    // Phase 6: Verify access removal
    const handleVerifyAccessRemoval = async () => {
        try {
            setCleanupLoading(true);
            setError("");
            const response = await api.post(`/problems/${id}/verify-access-removal`);
            const updatedProblem = response.data.problem;
            setProblem(updatedProblem);

            if (updatedProblem?.githubAccess?.cleanupStatus === "REMOVED") {
                setError("");
            } else {
                setError(
                    "The developer still has access to your repository. Please remove their collaborator permissions on GitHub before verifying again."
                );
            }
        } catch (err) {
            setError(err.response?.data?.message || "Unable to verify access removal");
        } finally {
            setCleanupLoading(false);
        }
    };

    // Phase 6: Refresh status while waiting for merge
    useEffect(() => {
        if (problem?.status !== STATUS.PR_SUBMITTED) return;

        let cancelled = false;
        let inFlight = false;

        const interval = setInterval(async () => {
            if (inFlight) return;
            inFlight = true;
            try {
                const response = await api.get(`/problems/${id}`);
                if (!cancelled) {
                    setProblem(current => current?.status === STATUS.PR_SUBMITTED
                        ? response.data.problem : current);
                }
            } catch {
                console.error("Status refresh failed");
            } finally {
                inFlight = false;
            }
        }, 10000);

        return () => {
            cancelled = true;
            clearInterval(interval);
        };
    }, [id, problem?.status]);

    return (
        <main className="mx-auto w-full max-w-7xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
            <PageHeader
                action={
                    <div className="flex flex-wrap items-center gap-2">
                        {problem && <StatusBadge status={problem.status} />}
                        {problem &&
                            ACTIVE_STATUSES.includes(problem.status) && (
                                <button
                                    className={secondaryButtonClass}
                                    disabled={
                                        accessLoading ||
                                        prLoading ||
                                        mergeLoading ||
                                        cleanupLoading
                                    }
                                    onClick={handleRefreshStatus}
                                    type="button"
                                >
                                    Refresh status
                                </button>
                            )}
                    </div>
                }
                description={
                    problem?.description ||
                    "Continue the discussion, coordinate repository work, and review the pull request in one shared workspace."
                }
                eyebrow="Collaboration workspace"
                title={problem?.title || "Fix Room"}
            />

            {error && (
                <div className="mb-5">
                    <ErrorMessage>{error}</ErrorMessage>
                </div>
            )}

            {!problem ? (
                error ? null : <LoadingState label="Loading workspace…" />
            ) : (
                <>
                    <section className="mb-6 grid gap-3 rounded-xl border border-border bg-surface p-4 shadow-sm sm:grid-cols-2 sm:p-5">
                        {(isAsker || isHelper) && (
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-secondary-text">
                                    Your role
                                </p>
                                <div className="mt-1 flex items-center gap-1">
                                    <p className="text-sm font-medium text-primary">
                                        {isAsker ? "Problem Owner" : "Contributor"}
                                    </p>
                                    <ParticipantProfileLink
                                        label={isAsker ? "Owner" : "Contributor"}
                                        userId={
                                            isAsker
                                                ? problem.askerId
                                                : problem.helperId
                                        }
                                    />
                                </div>
                            </div>
                        )}
                        {problem.githubRepository?.fullName &&
                            [STATUS.ACTIVE_CODING, STATUS.PR_SUBMITTED, STATUS.COMPLETED]
                                .includes(problem.status) &&
                            (isAsker || isHelper) && (
                                <div className="sm:text-right">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-secondary-text">
                                        Repository
                                    </p>
                                    <p className="mt-1 truncate text-sm font-medium text-primary">
                                        {problem.githubRepository.fullName}
                                        {typeof problem.githubRepository.private === "boolean" &&
                                            ` · ${problem.githubRepository.private ? "Private" : "Public"}`}
                                    </p>
                                </div>
                            )}
                    </section>

                    <section
                        aria-label="Collaboration progress"
                        className="mb-6 rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5"
                    >
                        <SectionHeading
                            description="Progress reflects the problem's current lifecycle status."
                            title="Collaboration progress"
                        />
                        <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                            {collaborationSteps.map((step, index) => {
                                const isCurrent = index === currentStepIndex;
                                const isComplete = currentStepIndex > index;

                                return (
                                    <li
                                        aria-current={isCurrent ? "step" : undefined}
                                        className={`rounded-lg border p-3 ${
                                            isCurrent
                                                ? "border-accent/30 bg-accent/5"
                                                : isComplete
                                                    ? "border-success/25 bg-success/5"
                                                    : "border-border bg-background"
                                        }`}
                                        key={step.status}
                                    >
                                        <div className="flex items-start gap-3">
                                            <span
                                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-sm font-semibold ${
                                                    isCurrent
                                                        ? "bg-accent text-white"
                                                        : isComplete
                                                            ? "bg-success/15 text-primary"
                                                            : "bg-surface text-secondary-text"
                                                }`}
                                            >
                                                {isComplete ? (
                                                    <svg
                                                        aria-hidden="true"
                                                        className="h-4 w-4"
                                                        fill="none"
                                                        viewBox="0 0 20 20"
                                                    >
                                                        <path
                                                            d="m4 10 4 4 8-8"
                                                            stroke="currentColor"
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            strokeWidth="2"
                                                        />
                                                    </svg>
                                                ) : (
                                                    index + 1
                                                )}
                                            </span>
                                            <div className="min-w-0">
                                                <p className="text-sm font-semibold leading-5 text-primary">
                                                    {step.title}
                                                </p>
                                                <p className="mt-1 text-xs leading-5 text-secondary-text">
                                                    {step.description}
                                                </p>
                                                <p className="mt-2 text-[10px] font-semibold tracking-wide text-secondary-text">
                                                    {step.status}
                                                </p>
                                            </div>
                                        </div>
                                    </li>
                                );
                            })}
                        </ol>
                        {problem.status === STATUS.OPEN && (
                            <p className="mt-3 text-sm text-secondary-text">
                                Collaboration progress begins when a request is accepted.
                            </p>
                        )}
                    </section>

                    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.8fr)] lg:gap-8">
                        <section
                            aria-labelledby="workspace-chat-title"
                            className="flex min-h-[560px] flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-sm"
                        >
                            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
                                <div>
                                    <h2
                                        className="text-lg font-semibold text-primary"
                                        id="workspace-chat-title"
                                    >
                                        Messages
                                    </h2>
                                    <p className="mt-1 text-sm text-secondary-text">
                                        Shared conversation for this problem.
                                    </p>
                                </div>
                                <span
                                    className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1 text-xs font-semibold ${
                                        roomJoined
                                            ? "border-success/25 bg-success/10 text-primary"
                                            : "border-border bg-background text-secondary-text"
                                    }`}
                                >
                                    <span
                                        aria-hidden="true"
                                        className={`h-2 w-2 rounded-full ${
                                            roomJoined ? "bg-success" : "bg-slate-400"
                                        }`}
                                    />
                                    {roomJoined ? "Room connected" : "Connecting"}
                                </span>
                            </header>

                            {!roomJoined && (
                                <p className="border-b border-border bg-background px-4 py-2.5 text-sm text-secondary-text sm:px-5">
                                    Chat room not connected.
                                </p>
                            )}

                            <div
                                aria-label="Chat messages"
                                aria-live="polite"
                                className="min-h-[320px] max-h-[60vh] flex-1 space-y-4 overflow-y-auto p-4 sm:p-5"
                                id="workspace-messages"
                                role="log"
                            >
                                {messages.length === 0 ? (
                                    <EmptyState
                                        description={
                                            canChat
                                                ? "Messages for this collaboration will appear here."
                                                : "Messages will be available when collaboration begins."
                                        }
                                        title="No messages yet"
                                    />
                                ) : (
                                    messages.map((message) => {
                                        const senderId =
                                            message.senderId?._id ??
                                            message.senderId;
                                        const isOwnMessage =
                                            String(senderId) ===
                                            String(currentUserId);
                                        const senderRoleLabel =
                                            isAsker
                                                ? "Contributor"
                                                : isHelper
                                                    ? "Problem Owner"
                                                    : "";
                                        const senderLabel =
                                            message.senderId?.username ||
                                            (isOwnMessage
                                                ? "You"
                                                : senderRoleLabel);
                                        const timestamp =
                                            formatMessageTimestamp(message.createdAt);

                                        return (
                                            <div
                                                className={`flex ${
                                                    isOwnMessage
                                                        ? "justify-end"
                                                        : "justify-start"
                                                }`}
                                                key={message._id}
                                            >
                                                <div
                                                    className={`max-w-[88%] rounded-xl px-4 py-3 sm:max-w-[78%] ${
                                                        isOwnMessage
                                                            ? "rounded-br-sm bg-primary text-white"
                                                            : "rounded-bl-sm border border-border bg-background text-primary"
                                                    }`}
                                                >
                                                    {(senderLabel || timestamp) && (
                                                        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                                                            {senderLabel && (
                                                                <div className="flex items-center gap-1">
                                                                    <p
                                                                        className={`text-xs font-semibold ${
                                                                            isOwnMessage
                                                                                ? "text-white"
                                                                                : "text-secondary-text"
                                                                        }`}
                                                                    >
                                                                        {senderLabel}
                                                                    </p>
                                                                    {!isOwnMessage &&
                                                                        senderRoleLabel &&
                                                                        !message.senderId?.username && (
                                                                            <ParticipantProfileLink
                                                                                label={
                                                                                    isAsker
                                                                                        ? "Contributor"
                                                                                        : "Owner"
                                                                                }
                                                                                userId={senderId}
                                                                            />
                                                                        )}
                                                                </div>
                                                            )}
                                                            {timestamp && (
                                                                <time
                                                                    className={`text-[11px] ${
                                                                        isOwnMessage
                                                                            ? "text-slate-300"
                                                                            : "text-secondary-text"
                                                                    }`}
                                                                    dateTime={message.createdAt}
                                                                >
                                                                    {timestamp}
                                                                </time>
                                                            )}
                                                        </div>
                                                    )}
                                                    <p className="whitespace-pre-wrap break-words text-sm leading-6">
                                                        {message.content}
                                                    </p>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>

                            {problem.status === STATUS.COMPLETED ? (
                                <div className="border-t border-border bg-background px-4 py-4 sm:px-5">
                                    <p className="text-sm font-medium text-secondary-text">
                                        This chat is read-only.
                                    </p>
                                </div>
                            ) : canChat ? (
                                <div className="border-t border-border p-4 sm:p-5">
                                    <label
                                        className="mb-2 block text-sm font-medium text-primary"
                                        htmlFor="workspace-message"
                                    >
                                        Message
                                    </label>
                                    <div className="flex flex-col gap-2 sm:flex-row">
                                        <input
                                            className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm text-primary shadow-sm placeholder:text-secondary-text focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/10 disabled:cursor-not-allowed disabled:bg-background"
                                            disabled={!roomJoined}
                                            id="workspace-message"
                                            onChange={e =>
                                                setNewMessage(e.target.value)
                                            }
                                            placeholder="Type your message..."
                                            type="text"
                                            value={newMessage}
                                        />
                                        <button
                                            className={primaryButtonClass}
                                            disabled={
                                                !roomJoined || !newMessage.trim()
                                            }
                                            onClick={handleSendMessage}
                                            type="button"
                                        >
                                            Send
                                        </button>
                                    </div>
                                </div>
                            ) : null}
                        </section>

                        <aside className="rounded-xl border border-border bg-surface p-5 shadow-sm sm:p-6">
                            <SectionHeading title="Collaboration actions" />

                            {problem.status === STATUS.IN_DISCUSSION && (
                                <div className="space-y-4">
                                    <p className="text-sm leading-6 text-secondary-text">
                                        Discuss the problem before starting development.
                                    </p>

                                    {isAsker && !invitationSent && (
                                        <div className="rounded-lg border border-border bg-background p-4">
                                            <p className="text-sm font-semibold text-primary">
                                                Repository access
                                            </p>
                                            <p className="mt-1 text-sm leading-6 text-secondary-text">
                                                Grant the collaborator access when you are ready for development to begin.
                                            </p>
                                            <button
                                                className={`${primaryButtonClass} mt-4 w-full`}
                                                disabled={accessLoading}
                                                onClick={handleGrantAccess}
                                                type="button"
                                            >
                                                {accessLoading
                                                    ? "Processing..."
                                                    : "Grant Repository Access"}
                                            </button>
                                        </div>
                                    )}

                                    {isHelper && !invitationSent && (
                                        <p className="rounded-lg border border-warning/25 bg-warning/10 px-4 py-3 text-sm leading-6 text-primary">
                                            Waiting for the problem owner to grant repository access.
                                        </p>
                                    )}

                                    {invitationSent && (
                                        <div className="space-y-4 rounded-lg border border-border bg-background p-4">
                                            <div>
                                                <p className="text-sm font-semibold text-primary">
                                                    {isHelper
                                                        ? "Accept your repository invitation"
                                                        : "Invitation status"}
                                                </p>
                                                <p className="mt-1 text-sm leading-6 text-secondary-text">
                                                    {isHelper
                                                        ? "The problem owner has invited you to collaborate on their GitHub repository. You must accept this invitation before you can start working on the problem."
                                                        : "GitHub collaborator invitation has been sent."}
                                                </p>
                                            </div>

                                            {isHelper && (
                                                <div className="space-y-3 border-t border-border pt-3">
                                                    <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-6 text-secondary-text">
                                                        <li>Open the invitation using your connected GitHub account.</li>
                                                        <li>Accept the collaborator invitation on GitHub.</li>
                                                        <li>Return to Solvify and click Verify Repository Access to begin working.</li>
                                                    </ol>
                                                    <a
                                                        className={`${secondaryButtonClass} w-full`}
                                                        href={invitationUrl || "https://github.com/notifications"}
                                                        rel="noopener noreferrer"
                                                        target="_blank"
                                                    >
                                                        {invitationUrl
                                                            ? "Accept GitHub Invitation"
                                                            : "Open GitHub Notifications"}
                                                    </a>
                                                    {!invitationUrl && (
                                                        <p className="text-sm leading-6 text-secondary-text">
                                                            If you do not see the invitation in GitHub Notifications, check the inbox and spam folder for the email associated with your GitHub account.
                                                        </p>
                                                    )}
                                                </div>
                                            )}

                                            {(isAsker || isHelper) && (
                                                <button
                                                    className={`${secondaryButtonClass} w-full`}
                                                    disabled={accessLoading}
                                                    onClick={handleVerifyAccess}
                                                    type="button"
                                                >
                                                    {accessLoading
                                                        ? "Verifying..."
                                                        : "Verify Repository Access"}
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {problem.status === STATUS.ACTIVE_CODING && (
                                <div className="space-y-4">
                                    <p className="rounded-lg border border-success/25 bg-success/10 px-4 py-3 text-sm leading-6 text-primary">
                                        Repository access verified. Development is in progress.
                                    </p>

                                    {problem.githubRepository?.url && (
                                        <a
                                            className={`${secondaryButtonClass} w-full`}
                                            href={problem.githubRepository.url}
                                            rel="noopener noreferrer"
                                            target="_blank"
                                        >
                                            Open GitHub Repository
                                        </a>
                                    )}

                                    {isHelper && (
                                        <div className="rounded-lg border border-border bg-background p-4">
                                            <h3 className="font-semibold text-primary">
                                                Submit pull request
                                            </h3>
                                            <p className="mt-1 text-sm leading-6 text-secondary-text">
                                                Create a pull request on GitHub and submit its URL here.
                                            </p>
                                            <label
                                                className="mb-2 mt-4 block text-sm font-medium text-primary"
                                                htmlFor="pull-request-url"
                                            >
                                                Pull request URL
                                            </label>
                                            <input
                                                className="w-full rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm text-primary shadow-sm placeholder:text-secondary-text focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/10 disabled:cursor-not-allowed disabled:bg-background"
                                                disabled={prLoading}
                                                id="pull-request-url"
                                                onChange={e =>
                                                    setPrUrl(e.target.value)
                                                }
                                                placeholder="Enter GitHub PR URL"
                                                type="url"
                                                value={prUrl}
                                            />
                                            <button
                                                className={`${primaryButtonClass} mt-3 w-full`}
                                                disabled={
                                                    prLoading || !prUrl.trim()
                                                }
                                                onClick={handleSubmitPR}
                                                type="button"
                                            >
                                                {prLoading
                                                    ? "Submitting..."
                                                    : "Submit Pull Request"}
                                            </button>
                                        </div>
                                    )}

                                    {isAsker && (
                                        <p className="rounded-lg border border-border bg-background px-4 py-3 text-sm leading-6 text-secondary-text">
                                            Waiting for the developer to submit a pull request.
                                        </p>
                                    )}
                                </div>
                            )}

                            {(problem.status === STATUS.PR_SUBMITTED ||
                                problem.status === STATUS.COMPLETED) &&
                                problem.githubPR?.url && (
                                    <div className="space-y-4">
                                        <div className="rounded-lg border border-border bg-background p-4">
                                            <h3 className="font-semibold text-primary">
                                                Submitted pull request
                                            </h3>
                                            <dl className="mt-3 space-y-2 text-sm">
                                                {problem.githubPR.title && (
                                                    <div>
                                                        <dt className="text-xs font-medium uppercase tracking-wide text-secondary-text">
                                                            Title
                                                        </dt>
                                                        <dd className="mt-0.5 break-words font-medium text-primary">
                                                            {problem.githubPR.title}
                                                        </dd>
                                                    </div>
                                                )}
                                                {problem.githubPR.number != null && (
                                                    <div>
                                                        <dt className="text-xs font-medium uppercase tracking-wide text-secondary-text">
                                                            Pull request
                                                        </dt>
                                                        <dd className="mt-0.5 font-medium text-primary">
                                                            #{problem.githubPR.number}
                                                        </dd>
                                                    </div>
                                                )}
                                                {problem.githubPR.headBranch && (
                                                    <div>
                                                        <dt className="text-xs font-medium uppercase tracking-wide text-secondary-text">
                                                            Source branch
                                                        </dt>
                                                        <dd className="mt-0.5 break-all font-medium text-primary">
                                                            {problem.githubPR.headBranch}
                                                        </dd>
                                                    </div>
                                                )}
                                                {problem.githubPR.baseBranch && (
                                                    <div>
                                                        <dt className="text-xs font-medium uppercase tracking-wide text-secondary-text">
                                                            Target branch
                                                        </dt>
                                                        <dd className="mt-0.5 break-all font-medium text-primary">
                                                            {problem.githubPR.baseBranch}
                                                        </dd>
                                                    </div>
                                                )}
                                            </dl>
                                            <a
                                                className="mt-4 inline-flex text-sm font-semibold text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                                                href={problem.githubPR.url}
                                                rel="noopener noreferrer"
                                                target="_blank"
                                            >
                                                View Pull Request on GitHub
                                            </a>
                                        </div>

                                        {problem.status === STATUS.PR_SUBMITTED && (
                                            <div className="space-y-3">
                                                {isAsker && (
                                                    <p className="text-sm leading-6 text-secondary-text">
                                                        Review the PR on GitHub. Discuss any improvements before merging.
                                                    </p>
                                                )}
                                                {isHelper && (
                                                    <p className="text-sm leading-6 text-secondary-text">
                                                        Waiting for the problem owner to review and merge your pull request.
                                                    </p>
                                                )}
                                                {(isAsker || isHelper) && (
                                                    <button
                                                        className={`${primaryButtonClass} w-full`}
                                                        disabled={mergeLoading}
                                                        onClick={handleVerifyMerge}
                                                        type="button"
                                                    >
                                                        {mergeLoading
                                                            ? "Verifying..."
                                                            : "Verify PR Merge"}
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}

                            {problem.status === STATUS.COMPLETED && (
                                <div className="mt-5 space-y-4 border-t border-border pt-5">
                                    <div className="rounded-lg border border-success/25 bg-success/10 p-4">
                                        <h3 className="font-semibold text-primary">
                                            Problem completed
                                        </h3>
                                        <p className="mt-2 text-sm leading-6 text-primary">
                                            The pull request has been successfully merged.
                                        </p>
                                        <p className="mt-2 text-sm leading-6 text-primary">
                                            The developer has earned reputation.
                                        </p>
                                        <p className="mt-2 text-sm font-medium text-primary">
                                            This workspace is now read-only.
                                        </p>
                                    </div>

                                    {isAsker &&
                                        problem.githubAccess?.cleanupStatus === "PENDING" && (
                                            <div className="space-y-4 rounded-lg border border-warning/25 bg-warning/10 p-4">
                                                <h3 className="font-semibold text-primary">
                                                    Remove temporary repository access
                                                </h3>
                                                <p className="text-sm leading-6 text-primary">
                                                    This collaboration has been completed successfully. The developer may still have write access to your GitHub repository. If the developer no longer needs access, you can remove their collaborator permissions to keep your repository secure.
                                                </p>
                                                {problem.githubAccess?.githubUsername && (
                                                    <p className="text-sm text-primary">
                                                        Developer GitHub username:{" "}
                                                        <span className="font-semibold">
                                                            @{problem.githubAccess.githubUsername}
                                                        </span>
                                                    </p>
                                                )}
                                                <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-6 text-primary">
                                                    <li>Click Manage Repository Access below.</li>
                                                    <li>Locate the developer&apos;s GitHub username under Manage access.</li>
                                                    <li>Remove their collaborator access on GitHub.</li>
                                                    <li>Return to Solvify and click Verify Access Removal.</li>
                                                </ol>
                                                <p className="text-sm leading-6 text-primary">
                                                    Solvify will check GitHub to confirm that the developer no longer has access to your repository.
                                                </p>
                                                <p className="rounded-lg border border-warning/30 bg-surface px-3 py-2.5 text-sm font-medium leading-6 text-primary">
                                                    Do not remove access if the developer is still working on another collaboration in this repository or requires access for another reason.
                                                </p>
                                                <div className="flex flex-col gap-2 sm:flex-row">
                                                    {repositoryAccessSettingsUrl && (
                                                        <a
                                                            className={`${secondaryButtonClass} w-full`}
                                                            href={repositoryAccessSettingsUrl}
                                                            rel="noopener noreferrer"
                                                            target="_blank"
                                                        >
                                                            Manage Repository Access
                                                        </a>
                                                    )}
                                                    <button
                                                        className={`${primaryButtonClass} w-full`}
                                                        disabled={cleanupLoading}
                                                        onClick={handleVerifyAccessRemoval}
                                                        type="button"
                                                    >
                                                        {cleanupLoading
                                                            ? "Verifying..."
                                                            : "Verify Access Removal"}
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                    {isAsker &&
                                        problem.githubAccess?.cleanupStatus === "REMOVED" && (
                                            <p className="rounded-lg border border-success/25 bg-success/10 px-4 py-3 text-sm leading-6 text-primary">
                                                Temporary repository access has been successfully removed and verified.
                                            </p>
                                        )}
                                </div>
                            )}
                        </aside>
                    </div>
                </>
            )}
        </main>
    );
}

export default FixRoom;