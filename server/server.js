const express = require("express");
require("dotenv/config");

const http = require("http");
const cors = require("cors");

const initializeSocket = require("./sockets/socket.js");
const { connectDB } = require("./config/db.js");

const authMiddleware = require("./middlewares/authMiddleware");

const authRoutes = require("./routes/authRoutes.js");
const problemRoutes = require("./routes/problemRoutes.js");
const requestRoutes = require("./routes/requestRoutes.js");
const workspaceRoutes = require("./routes/workspaceRoutes.js");
const chatRoutes = require("./routes/chatRoutes.js");
const githubRoutes = require("./routes/githubRoutes.js");
const profileRoutes = require("./routes/profileRoutes");
const githubWebhookRoutes = require("./routes/githubWebhookRoutes");

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 5000;

const FRONTEND_URL =
    process.env.FRONTEND_URL || "http://localhost:5173";

app.disable("x-powered-by");

// GitHub webhook — must be before express.json()
app.use("/api/github/webhook", githubWebhookRoutes);

// CORS
app.use(cors({
    origin: FRONTEND_URL
}));

// JSON middleware
app.use(express.json({ limit: "100kb" }));

// API routes
app.use("/api", authRoutes);

app.use("/api/github", githubRoutes);

app.use("/api/problems", authMiddleware, problemRoutes);

app.use("/api/requests", authMiddleware, requestRoutes);

app.use("/api/workspace", authMiddleware, workspaceRoutes);

app.use("/api/chat", authMiddleware, chatRoutes);

app.use("/api/profile", authMiddleware, profileRoutes);

// Unknown routes
app.use((req, res) => {
    return res.status(404).json({
        success: false,
        message: "Route not found"
    });
});

// Global error handler
app.use((err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    console.error("Server error:", err.message);

    const status =
        err.status === 400 ? 400 :
        err.status === 413 ? 413 : 500;

    return res.status(status).json({
        success: false,
        message:
            status === 400 ? "Invalid request" :
            status === 413 ? "Request body too large" :
            "Internal server error"
    });
});

// Start server
const startServer = async () => {

    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is missing");
    }

    await connectDB();

    const io = initializeSocket(server);

    app.set("io", io);

    server.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
};

startServer().catch((error) => {
    console.error("Unable to start server:", error.message);
    process.exit(1);
});