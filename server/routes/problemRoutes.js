const express = require("express");

const {
    createProblem,
    getOpenProblems,
    getProblemById,
    deleteProblem
} = require("../controllers/problem.js");

const {
    grantRepositoryAccess,
    verifyRepositoryAccess,
    verifyAccessRemoval
} = require("../controllers/githubAccessController");

const {
    submitPullRequest,
    verifyPullRequestMerge
} = require("../controllers/githubPullRequestController");

const router = express.Router();

router.post("/", createProblem);
router.get("/open", getOpenProblems);
router.get("/:id", getProblemById);
router.delete("/:id", deleteProblem);

router.post("/:id/grant-access", grantRepositoryAccess);
router.post("/:id/verify-access", verifyRepositoryAccess);
router.post("/:id/submit-pr", submitPullRequest);
router.post("/:id/verify-merge", verifyPullRequestMerge);
router.post("/:id/verify-access-removal", verifyAccessRemoval);

module.exports = router;