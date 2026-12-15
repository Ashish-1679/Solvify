const express = require('express');
const router = express.Router();

const authMiddleware = require('../middlewares/authMiddleware');

const {
    connectGitHub,
    githubCallback,
    getGitHubStatus,
    installGitHubApp,
    getInstallations,
    getRepositories
} = require('../controllers/githubController');

router.get('/connect', authMiddleware, connectGitHub);

router.get('/callback', githubCallback);

router.get('/status', authMiddleware, getGitHubStatus);
router.get( '/install',authMiddleware, installGitHubApp);
router.get(
    '/installations',
    authMiddleware,
    getInstallations
);
router.get(
    '/repositories',
    authMiddleware,
    getRepositories
);
module.exports = router;