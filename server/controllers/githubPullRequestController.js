const Problem = require('../models/problem');
const User = require('../models/user');
const STATUS = require('../constants/problemStatus');
const {
    verifyAndCompleteProblem
} = require('../services/githubMergeService');
const {
    parsePullRequestUrl
} = require('../utils/parsePullRequestUrl');

const {
    getPullRequest
} = require('../services/githubPullRequestService');

const submitPullRequest = async (req, res) => {
    try {
        const { prUrl } = req.body;

        const problem = await Problem.findById(
            req.params.id
        );

        if (!problem) {
            return res.status(404).json({
                success: false,
                message: 'Problem not found'
            });
        }

        // Only assigned helper can submit PR
        if (
            String(problem.helperId) !==
            String(req.user.id)
        ) {
            return res.status(403).json({
                success: false,
                message: 'Only the assigned helper can submit a PR'
            });
        }

        if (problem.status !== STATUS.ACTIVE_CODING) {
            return res.status(409).json({
                success: false,
                message: 'Problem must be in active coding'
            });
        }

        const helper = await User.findById(req.user.id);

        if (
            !helper?.githubConnected ||
            !helper.githubId ||
            helper.githubId !== problem.githubAccess?.githubUserId
        ) {
            return res.status(409).json({
                success: false,
                message: 'Helper GitHub account is invalid or changed'
            });
        }

        // Parse submitted URL
        const parsedPR = parsePullRequestUrl(prUrl);

        if (!parsedPR) {
            return res.status(400).json({
                success: false,
                message: 'Invalid GitHub pull request URL'
            });
        }

        const repository = problem.githubRepository;

        // Verify URL belongs to expected repository
        if (
            parsedPR.owner.toLowerCase() !==
                repository.owner.toLowerCase() ||
            parsedPR.repo.toLowerCase() !==
                repository.name.toLowerCase()
        ) {
            return res.status(400).json({
                success: false,
                message: 'PR belongs to a different repository'
            });
        }

        // Retrieve actual PR from GitHub
        const pullRequest = await getPullRequest(
            repository,
            parsedPR.number
        );

        // Verify actual repository identity
        if (
            String(pullRequest.base.repo.id) !==
            String(repository.repositoryId)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Pull request repository mismatch'
            });
        }

        // Verify actual PR author
        if (
            String(pullRequest.user.id) !==
            String(problem.githubAccess.githubUserId)
        ) {
            return res.status(403).json({
                success: false,
                message: 'Pull request was not created by the assigned helper'
            });
        }

        // Verify PR state
        if (
            pullRequest.state !== 'open' ||
            pullRequest.merged
        ) {
            return res.status(400).json({
                success: false,
                message: 'Pull request must be open and unmerged'
            });
        }

        // Verify target branch
        if (
            pullRequest.base.ref !==
            repository.defaultBranch
        ) {
            return res.status(400).json({
                success: false,
                message: 'PR must target the default branch'
            });
        }

        // Atomic database update
        const updatedProblem = await Problem.findOneAndUpdate(
            {
                _id: problem._id,
                helperId: req.user.id,
                status: STATUS.ACTIVE_CODING,
                'githubAccess.githubUserId': helper.githubId,
                'githubPR.pullRequestId': null
            },
            {
                $set: {
                    githubPR: {
                        pullRequestId: String(pullRequest.id),
                        number: pullRequest.number,
                        url: pullRequest.html_url,
                        title: pullRequest.title,
                        headBranch: pullRequest.head.ref,
                        baseBranch: pullRequest.base.ref
                    },

                    status: STATUS.PR_SUBMITTED,
                    prSubmittedAt: new Date()
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedProblem) {
            return res.status(409).json({
                success: false,
                message: 'Problem status has changed or PR already submitted'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Pull request submitted successfully',
            problem: updatedProblem
        });

    } catch (err) {

        console.error(
            'Pull request submission error:',
            err.message
        );

        if (err.code === 'PR_NOT_FOUND') {
            return res.status(404).json({
                success: false,
                message: 'Pull request not found or inaccessible'
            });
        }

        if (err.code === 11000) {
            return res.status(409).json({
                success: false,
                message: 'This PR is already associated with another problem'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Unable to submit pull request'
        });
    }
};
const verifyPullRequestMerge = async (req, res) => {

    try {

        const problem = await Problem.findById(
            req.params.id
        );

        if (!problem) {

            return res.status(404).json({
                success: false,
                message: 'Problem not found'
            });

        }

        const isAsker =
            String(problem.askerId) ===
            String(req.user.id);

        const isHelper =
            String(problem.helperId) ===
            String(req.user.id);

        if (!isAsker && !isHelper) {

            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });

        }

        if (problem.status === STATUS.COMPLETED) {

            return res.status(200).json({
                success: true,
                message: 'Problem already completed',
                problem
            });

        }

        if (problem.status !== STATUS.PR_SUBMITTED) {

            return res.status(409).json({
                success: false,
                message: 'No submitted PR to verify'
            });

        }

        const result =
            await verifyAndCompleteProblem(problem);

        if (!result.merged) {

            return res.status(200).json({
                success: true,

                merged: false,

                message: result.closed
                    ? 'PR was closed without merging. Reopen it on GitHub if you want to continue.'
                    : 'Pull request has not been merged yet',

                problem: result.problem
            });

        }

        return res.status(200).json({
            success: true,
            merged: true,
            message: 'Problem completed successfully',
            problem: result.problem
        });

    } catch (err) {

        console.error(
            'PR verification error:',
            err.message
        );

        return res.status(500).json({
            success: false,
            message: 'Unable to verify PR merge'
        });

    }

};
module.exports = {
    submitPullRequest,verifyPullRequestMerge
};