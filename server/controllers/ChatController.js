const Problem = require("../models/problem");
const Messages = require("../models/message");

const {
    canAccessWorkspace
} = require("../utils/workspaceAccess");

const getChatHistory = async (req, res) => {
    try {
        const prob_id = req.params.id;
        const user_id = req.user.id;

        const problem = await Problem.findById(prob_id);

        if (!problem) {
            return res.status(404).json({
                success: false,
                message: "Problem doesn't exist"
            });
        }

        // Centralized authorization
        if (!canAccessWorkspace(problem, user_id)) {
            return res.status(403).json({
                success: false,
                message: "Unauthorized request"
            });
        }

        const messages = await Messages.find({
            problemId: prob_id
        }).sort({ createdAt: 1 });

        return res.status(200).json({
            success: true,
            message: "History sent successfully",
            messages
        });

    } catch (err) {
        console.error("Chat history error:", err);

        return res.status(500).json({
            success: false,
            message: "Error occurred while sending the history"
        });
    }
};

const MessagesAsRead = async (req, res) => {
    try {
        const prob_id = req.params.id;
        const user_id = req.user.id;

        const problem = await Problem.findById(prob_id);

        if (!problem) {
            return res.status(404).json({
                success: false,
                message: "Problem doesn't exist"
            });
        }

        // Centralized authorization
        if (!canAccessWorkspace(problem, user_id)) {
            return res.status(403).json({
                success: false,
                message: "Unauthorized request"
            });
        }

        await Messages.updateMany(
            {
                problemId: prob_id,
                senderId: { $ne: user_id },
                isRead: false
            },
            {
                $set: { isRead: true }
            }
        );

        return res.status(200).json({
            success: true,
            message: "Messages Updated Successfully"
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: "Error occurred while updating messages"
        });
    }
};
module.exports = {getChatHistory,MessagesAsRead};