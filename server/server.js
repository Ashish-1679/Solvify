const express = require('express');
require('dotenv/config');
const initializeSocket = require("./sockets/socket.js");
const { connectDB } = require('./config/db.js');
const cors = require('cors');
const githubWebhookRoutes = require(
    './routes/githubWebhookRoutes'
);
const app = express();
const authMiddleware = require("./middlewares/authMiddleware");
app.use(
    '/api/github/webhook',
    githubWebhookRoutes
);
app.use(express.json());
app.use(cors());
const http = require('http');
const server = http.createServer(app);
const authRoutes = require("./routes/authRoutes.js");

const startServer = async () => {
  await connectDB();
const io = initializeSocket(server);
app.set("io",io);
  const PORT = process.env.PORT;
  server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};
const profileRoutes = require("./routes/profileRoutes");

const problemRoutes = require("./routes/problemRoutes.js");
const requestRoutes = require("./routes/requestRoutes.js");
const workspaceRoutes = require('./routes/workspaceRoutes.js');
const chatRoutes = require("./routes/chatRoutes.js");
const githubRoutes = require('./routes/githubRoutes.js');
app.use("/api", authRoutes);

app.use("/api/github", githubRoutes);

app.use("/api/problems", authMiddleware, problemRoutes);

app.use("/api/requests", authMiddleware, requestRoutes);

app.use("/api/workspace", authMiddleware, workspaceRoutes);

app.use("/api/chat", authMiddleware, chatRoutes);

app.use("/api/profile", authMiddleware, profileRoutes);
startServer().catch((error) => {
  console.error('Unable to start server:', error);
});


