
const express = require("express");
const router = express.Router();

const { getChatHistory } = require("../controllers/ChatController");

router.get("/:id/messages", getChatHistory);

module.exports = router;
