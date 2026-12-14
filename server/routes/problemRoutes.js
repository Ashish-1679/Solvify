const express = require('express');

const {
    createProblem,
    getOpenProblems,
    getProblemsPostedByMe,
    getProblemById,
    deleteProblem,
    resolveProblem,
    reopenProblem
} = require('../controllers/problem.js');

const {
    grantRepositoryAccess,
    verifyRepositoryAccess,
    verifyAccessRemoval
} = require('../controllers/githubAccessController');

const {
    submitPullRequest,
    verifyPullRequestMerge
} = require('../controllers/githubPullRequestController');

const router = express.Router();

router.post('/', createProblem);

router.get('/open', getOpenProblems);

router.get('/my-posted', getProblemsPostedByMe);

router.get('/:id', getProblemById);

router.delete('/:id', deleteProblem);

router.patch('/:id/resolve', resolveProblem);

router.patch('/:id/reopen', reopenProblem);

router.post(
    '/:id/grant-access',
    grantRepositoryAccess
);

router.post(
    '/:id/verify-access',
    verifyRepositoryAccess
);

router.post(
    '/:id/submit-pr',
    submitPullRequest
);

router.post(
    '/:id/verify-merge',
    verifyPullRequestMerge
);

router.post(
    '/:id/verify-access-removal',
    verifyAccessRemoval
);

module.exports = router;