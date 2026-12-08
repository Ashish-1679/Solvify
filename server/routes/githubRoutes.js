
const express = require('express');
const router = express.Router();

const authMiddleware = require('../middlewares/authMiddleware');
const { connectGitHub } = require('../controllers/githubController');

router.get('/connect', authMiddleware, connectGitHub);

module.exports = router;
