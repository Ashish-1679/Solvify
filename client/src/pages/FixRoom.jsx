import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import { connectSocket, disconnectSocket } from "../services/socket";
import { STATUS, ACTIVE_STATUSES } from "../constants/problemStatus";
import api from "../services/api";

function FixRoom() {

    const socketRef = useRef(null);
    const { id } = useParams();

    const [problem, setProblem] = useState(null);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState("");
    const [roomJoined, setRoomJoined] = useState(false);
    const [error, setError] = useState("");

    const canChat = ACTIVE_STATUSES.includes(problem?.status);

    // Socket connection
    useEffect(() => {

        setRoomJoined(false);
        setMessages([]);
        setProblem(null);
        setError("");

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
                if (prevMessages.some(msg => msg._id === message._id)) {
                    return prevMessages;
                }

                return [...prevMessages, message];
            });
        });

        // If the socket is already connected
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

    // Fetch message history after joining
    useEffect(() => {

        if (!roomJoined) return;

        let cancelled = false;

        const fetchMessages = async () => {
            try {
                const response = await api.get(`/chat/${id}/messages`);

                if (cancelled) return;

                setMessages(prevMessages => {
                    const history = response.data.messages;

                    const latestMessages = prevMessages.filter(
                        msg => !history.some(item => item._id === msg._id)
                    );

                    return [...history, ...latestMessages];
                });

                await api.patch(`/chat/${id}/read`);

            } catch (err) {
                if (!cancelled) {
                    setError(err.response?.data?.message || err.message);
                }
            }
        };

        fetchMessages();

        return () => {
            cancelled = true;
        };

    }, [id, roomJoined]);

    // Fetch problem details
    useEffect(() => {

        let cancelled = false;

        const fetchProblem = async () => {
            try {
                const response = await api.get(`/problems/${id}`);

                if (!cancelled) {
                    setProblem(response.data.problem);
                }

            } catch (err) {
                if (!cancelled) {
                    setError(err.response?.data?.message || err.message);
                }
            }
        };

        fetchProblem();

        return () => {
            cancelled = true;
        };

    }, [id]);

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

                    {problem.status === STATUS.IN_DISCUSSION && (
                        <p>Discuss the problem before starting development.</p>
                    )}

                    {problem.status === STATUS.ACTIVE_CODING && (
                        <p>Development is in progress.</p>
                    )}

                    {problem.status === STATUS.PR_SUBMITTED && (
                        <p>Pull request submitted for review.</p>
                    )}

                    {problem.status === STATUS.COMPLETED && (
                        <p>This collaboration has been completed.</p>
                    )}
                </div>
            )}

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
                        onChange={e => setNewMessage(e.target.value)}
                        placeholder="Type your message..."
                        disabled={!roomJoined}
                    />

                    <button
                        onClick={handleSendMessage}
                        disabled={!roomJoined || !newMessage.trim()}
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