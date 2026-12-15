const express = require('express');

const {
    handleGitHubWebhook
} = require('../controllers/githubWebhookController');

const router = express.Router();

router.post(
    '/',
    express.raw({
        type: 'application/json',
        limit: '25mb'
    }),
    handleGitHubWebhook
);

module.exports = router;