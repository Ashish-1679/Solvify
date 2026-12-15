import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import { connectSocket, disconnectSocket } from "../services/socket";
import { STATUS, ACTIVE_STATUSES } from "../constants/problemStatus";
import api from "../services/api";

function FixRoom() {

    const socketRef = useRef(null);
    const { id } = useParams();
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

    const canChat = ACTIVE_STATUSES.includes(problem?.status) &&
        problem?.status !== STATUS.COMPLETED;

    // Socket connection
    useEffect(() => {

        setRoomJoined(false);
        setMessages([]);
        setProblem(null);
        setError("");
        setPrUrl("");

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
            setProblem(response.data.problem);
            alert(response.data.message);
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
            } catch (err) {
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
        <div>
            <h1>Fix Room</h1>

            {error && <p>{error}</p>}

            {!problem && !error && (
                <p>Loading problem...</p>
            )}

            {problem && (
                <div>
                    <h2>{problem.title}</h2>

                    <p>{problem.description}</p>

                    <p>Status: {problem.status}</p>

                    {ACTIVE_STATUSES.includes(problem.status) && (
                        <button
                            onClick={handleRefreshStatus}
                            disabled={accessLoading || prLoading || mergeLoading || cleanupLoading}
                        >
                            Refresh Status
                        </button>
                    )}

                    {/* Phase 4: Repository access */}

                    {problem.status === STATUS.IN_DISCUSSION && (
                        <div>
                            <p>
                                Discuss the problem before
                                starting development.
                            </p>

                            {isAsker && !invitationSent && (
                                <button
                                    onClick={handleGrantAccess}
                                    disabled={accessLoading}
                                >
                                    {accessLoading
                                        ? "Processing..."
                                        : "Grant Repository Access"}
                                </button>
                            )}

                            {isHelper && !invitationSent && (
                                <p>
                                    Waiting for the asker
                                    to grant repository access.
                                </p>
                            )}

                            {invitationSent && (
                                <div>
                                    <p>
                                        GitHub collaborator
                                        invitation has been sent.
                                    </p>

                                    {isHelper && (
                                        <div>
                                            <p>
                                                Accept the invitation
                                                on GitHub first.
                                            </p>

                                            <a
                                                href="https://github.com/notifications"
                                                target="_blank"
                                                rel="noopener noreferrer"
                                            >
                                                Open GitHub Notifications
                                            </a>
                                        </div>
                                    )}

                                    {(isAsker || isHelper) && (
                                        <button
                                            onClick={handleVerifyAccess}
                                            disabled={accessLoading}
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

                    {/* Phase 5: Active coding and PR submission */}

                    {problem.status === STATUS.ACTIVE_CODING && (
                        <div>
                            <p>
                                Repository access verified.
                                Development is in progress.
                            </p>

                            {problem.githubRepository?.url && (
                                <a
                                    href={problem.githubRepository.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    Open GitHub Repository
                                </a>
                            )}

                            {isHelper && (
                                <div>
                                    <h3>Submit Pull Request</h3>

                                    <p>
                                        Create a pull request on GitHub
                                        and submit its URL here.
                                    </p>

                                    <input
                                        type="url"
                                        value={prUrl}
                                        onChange={e =>
                                            setPrUrl(e.target.value)
                                        }
                                        placeholder="Enter GitHub PR URL"
                                        disabled={prLoading}
                                    />

                                    <button
                                        onClick={handleSubmitPR}
                                        disabled={
                                            prLoading || !prUrl.trim()
                                        }
                                    >
                                        {prLoading
                                            ? "Submitting..."
                                            : "Submit Pull Request"}
                                    </button>
                                </div>
                            )}

                            {isAsker && (
                                <p>
                                    Waiting for the developer
                                    to submit a pull request.
                                </p>
                            )}
                        </div>
                    )}

                    {/* Phase 5: Display submitted PR */}

                    {(
                        problem.status === STATUS.PR_SUBMITTED ||
                        problem.status === STATUS.COMPLETED
                    ) && problem.githubPR?.url && (
                        <div>
                            <h3>Submitted Pull Request</h3>

                            <p>
                                Title: {problem.githubPR.title}
                            </p>

                            <p>
                                PR Number: #{problem.githubPR.number}
                            </p>

                            <p>
                                Source Branch:
                                {" "}{problem.githubPR.headBranch}
                            </p>

                            <p>
                                Target Branch:
                                {" "}{problem.githubPR.baseBranch}
                            </p>

                            <a
                                href={problem.githubPR.url}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                View Pull Request on GitHub
                            </a>

                            {problem.status === STATUS.PR_SUBMITTED && (
                                <div>
                                    {isAsker && (
                                        <p>
                                            Review the PR on GitHub.
                                            Discuss any improvements
                                            before merging.
                                        </p>
                                    )}

                                    {isHelper && (
                                        <p>
                                            Waiting for the asker
                                            to review and merge
                                            your pull request.
                                        </p>
                                    )}

                                    {(isAsker || isHelper) && (
                                        <button onClick={handleVerifyMerge} disabled={mergeLoading}>
                                            {mergeLoading ? "Verifying..." : "Verify PR Merge"}
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {problem.status === STATUS.COMPLETED && (
                        <div>
                            <h2>Problem Completed</h2>
                            <p>The pull request has been successfully merged.</p>
                            <p>The developer has earned reputation.</p>
                            <p>This workspace is now read-only.</p>

                            {isAsker && problem.githubAccess?.cleanupStatus === "PENDING" && (
                                <div>
                                    <p>Review the developer's temporary repository access.</p>
                                    <p>Do not remove access if the developer still needs it for another collaboration.</p>
                                    {problem.githubRepository?.url && (
                                        <a
                                            href={`${problem.githubRepository.url}/settings/access`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            Manage Repository Access
                                        </a>
                                    )}
                                    <button onClick={handleVerifyAccessRemoval} disabled={cleanupLoading}>
                                        {cleanupLoading ? "Verifying..." : "Verify Access Removal"}
                                    </button>
                                </div>
                            )}

                            {isAsker && problem.githubAccess?.cleanupStatus === "REMOVED" && (
                                <p>Temporary repository access removal verified.</p>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Chat section */}

            <h2>Messages</h2>

            {!roomJoined && <p>Chat room not connected.</p>}

            {messages.map(message => (
                <div key={message._id}>
                    <p>{message.senderId}</p>
                    <p>{message.content}</p>
                </div>
            ))}

            {canChat && (
                <div>
                    <input
                        type="text"
                        value={newMessage}
                        onChange={e =>
                            setNewMessage(e.target.value)
                        }
                        placeholder="Type your message..."
                        disabled={!roomJoined}
                    />

                    <button
                        onClick={handleSendMessage}
                        disabled={
                            !roomJoined || !newMessage.trim()
                        }
                    >
                        Send
                    </button>
                </div>
            )}

            {problem?.status === STATUS.COMPLETED && (
                <p>This chat is read-only.</p>
            )}
        </div>
    );
}

export default FixRoom;