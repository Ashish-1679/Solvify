const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const Problem = require("../models/problem.js");
const Message = require("../models/message.js");

const {
    canAccessWorkspace,
    canSendMessage
} = require("../utils/workspaceAccess");

const initializeSocket = (server) => {

    const io = new Server(server, {
        cors: {
            origin:
                process.env.FRONTEND_URL ||
                "http://localhost:5173"
        }
    });

    // Socket authentication
    io.use((socket, next) => {

        const token =
            socket.handshake.auth?.token ||
            socket.handshake.headers.authorization?.split(" ")[1];

        if (!token) {
            return next(new Error("Authentication required"));
        }

        try {
            const decoded = jwt.verify(
                token,
                process.env.JWT_SECRET,
                {
                    algorithms: ["HS256"],
                    maxAge: "7d"
                }
            );

            if (
                typeof decoded.userId !== "string" ||
                !/^[0-9a-fA-F]{24}$/.test(decoded.userId)
            ) {
                return next(new Error("Invalid token"));
            }

            socket.userId = decoded.userId;

            next();

        } catch (err) {
            return next(new Error("Invalid or expired token"));
        }
    });

    io.on("connection", (socket) => {

        console.log("User connected:", socket.id);

        // Join workspace
        socket.on("joinRoom", async (problemId) => {
            try {

                if (
                    typeof problemId !== "string" ||
                    !/^[0-9a-fA-F]{24}$/.test(problemId)
                ) {
                    socket.emit("errorMessage", "Invalid problem ID");
                    return;
                }

                const problem = await Problem.findById(problemId);

                if (!problem) {
                    socket.emit("errorMessage", "Problem not found");
                    return;
                }

                // Workspace authorization
                if (!canAccessWorkspace(problem, socket.userId)) {
                    socket.emit("errorMessage", "Workspace access denied");
                    return;
                }

                socket.join(problemId);

                socket.emit("RoomJoined", {
                    success: true,
                    message: "Joined Successfully",
                    problemId: problemId
                });

            } catch (err) {
                socket.emit("errorMessage", "Unable to join room");
            }
        });

        // Send message
        socket.on("sendMessage", async (data = {}) => {
            try {

                if (
                    !data ||
                    typeof data !== "object" ||
                    Array.isArray(data)
                ) {
                    socket.emit("errorMessage", "Invalid message data");
                    return;
                }

                const { problemId, content } = data;

                if (
                    typeof problemId !== "string" ||
                    !/^[0-9a-fA-F]{24}$/.test(problemId)
                ) {
                    socket.emit("errorMessage", "Invalid problem ID");
                    return;
                }

                if (
                    typeof content !== "string" ||
                    !content.trim()
                ) {
                    socket.emit("errorMessage", "Message cannot be empty");
                    return;
                }

                // Message length validation
                if (content.trim().length > 5000) {
                    socket.emit("errorMessage", "Message is too long");
                    return;
                }

                if (!socket.rooms.has(problemId)) {
                    socket.emit("errorMessage", "Join the chat room first");
                    return;
                }

                const problem = await Problem.findById(problemId);

                if (!problem) {
                    socket.emit("errorMessage", "Problem not found");
                    return;
                }

                // Message authorization
                if (!canSendMessage(problem, socket.userId)) {
                    socket.emit(
                        "errorMessage",
                        "You are not allowed to send messages in this chat"
                    );
                    return;
                }

                const newMessage = await Message.create({
                    problemId: problemId,
                    senderId: socket.userId,
                    content: content.trim(),
                    isRead: false
                });

                io.to(problemId).emit("newMessage", newMessage);

            } catch (err) {
                console.error("Error sending message:", err.message);
                socket.emit("errorMessage", "Unable to send message");
            }
        });

        socket.on("disconnect", () => {
            console.log("User disconnected:", socket.id);
        });
    });

    return io;
};

module.exports = initializeSocket;