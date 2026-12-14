const Problem = require('../models/problem');
const STATUS = require('../constants/problemStatus');
const {
    verifyAndCompleteProblem
} = require('../services/githubMergeService');
const {
    verifyGitHubWebhook
} = require('../utils/verifyGitHubWebhook');

const handleGitHubWebhook = async (req, res) => {

    try {

        const signature = req.get(
            'X-Hub-Signature-256'
        );

        const event = req.get(
            'X-GitHub-Event'
        );

        // Verify webhook authenticity
        const isValid = verifyGitHubWebhook(
            req.body,
            signature
        );

        if (!isValid) {
            return res.status(401).json({
                success: false,
                message: 'Invalid webhook signature'
            });
        }

        // Convert verified raw body into JSON
        let payload;

        try {
            payload = JSON.parse(
                req.body.toString('utf8')
            );
        } catch (err) {
            return res.status(400).json({
                success: false,
                message: 'Invalid webhook payload'
            });
        }

        // Ignore unrelated events
        if (event !== 'pull_request') {
            return res.status(200).json({
                success: true,
                message: 'Event ignored'
            });
        }

        const pullRequest = payload?.pull_request;

        // Only process merged pull requests
        if (
            payload?.action !== 'closed' ||
            pullRequest?.merged !== true
        ) {
            return res.status(200).json({
                success: true,
                message: 'PR merge not detected'
            });
        }

        if (
            !pullRequest.id ||
            !pullRequest.number ||
            !pullRequest.user?.id ||
            !pullRequest.base?.repo?.id ||
            !payload.repository?.id ||
            !payload.installation?.id
        ) {
            return res.status(400).json({
                success: false,
                message: 'Missing pull request information'
            });
        }

        // Find corresponding Solvify problem
        const problem = await Problem.findOne({
            'githubPR.pullRequestId':
                String(pullRequest.id)
        });

        if (!problem) {
            return res.status(200).json({
                success: true,
                message: 'PR not tracked by Solvify'
            });
        }

        if (problem.status === STATUS.COMPLETED) {
            return res.status(200).json({
                success: true,
                message: 'Problem already completed'
            });
        }

        if (problem.status !== STATUS.PR_SUBMITTED) {
            return res.status(200).json({
                success: true,
                message: 'Problem is not awaiting PR merge'
            });
        }

        // Verify repository, installation and PR identity
        if (
            String(problem.githubRepository.repositoryId) !==
                String(payload.repository.id) ||

            String(problem.githubRepository.repositoryId) !==
                String(pullRequest.base.repo.id) ||

            String(problem.githubRepository.installationId) !==
                String(payload.installation.id) ||

            problem.githubPR.number !== pullRequest.number ||

            String(problem.githubAccess.githubUserId) !==
                String(pullRequest.user.id) ||

            problem.githubPR.baseBranch !==
                pullRequest.base.ref
        ) {
            return res.status(409).json({
                success: false,
                message: 'Pull request information mismatch'
            });
        }

       const result = await verifyAndCompleteProblem(
    problem
);

if (!result.merged) {

    return res.status(200).json({
        success: true,
        message: 'Pull request is not merged'
    });

}

console.log(
    'Problem completed:',
    result.problem._id
);

return res.status(200).json({
    success: true,
    message: 'Problem completed successfully'
});

    } catch (err) {
        console.error(
            'GitHub webhook error:',
            err.message
        );

        return res.status(500).json({
            success: false,
            message: 'Unable to process GitHub webhook'
        });
    }
};

module.exports = {
    handleGitHubWebhook
};