const STATUS = require('../constants/problemStatus');

const {
    getPullRequest
} = require('./githubPullRequestService');

const {
    completeProblem
} = require('./problemCompletionService');

const verifyAndCompleteProblem = async (problem) => {

    if (problem.status === STATUS.COMPLETED) {
        return {
            merged: true,
            problem
        };
    }

    if (
        problem.status !== STATUS.PR_SUBMITTED ||
        !problem.githubPR?.pullRequestId
    ) {
        throw new Error(
            'Problem is not awaiting PR merge'
        );
    }

    const pullRequest = await getPullRequest(
        problem.githubRepository,
        problem.githubPR.number
    );

    // Verify PR identity
    if (

        String(pullRequest.id) !==
            String(problem.githubPR.pullRequestId) ||

        pullRequest.number !==
            problem.githubPR.number ||

        String(pullRequest.base?.repo?.id) !==
            String(problem.githubRepository.repositoryId) ||

        String(pullRequest.user?.id) !==
            String(problem.githubAccess.githubUserId) ||

        pullRequest.base?.ref !==
            problem.githubPR.baseBranch

    ) {

        throw new Error(
            'Pull request information mismatch'
        );

    }

    if (pullRequest.merged !== true) {

        return {
            merged: false,
            closed: pullRequest.state === 'closed',
            problem
        };

    }

    const updatedProblem = await completeProblem(
        problem._id,
        problem.githubPR.pullRequestId
    );

    if (
        !updatedProblem ||
        updatedProblem.status !== STATUS.COMPLETED
    ) {
        throw new Error(
            'Problem changed during completion'
        );
    }

    return {
        merged: true,
        problem: updatedProblem
    };
};

module.exports = {
    verifyAndCompleteProblem
};