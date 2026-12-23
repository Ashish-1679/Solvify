const User = require('../models/user');
const Problem = require('../models/problem');
const STATUS = require('../constants/problemStatus');

const {
    validateRepository
} = require('../services/githubInstallationService');

const {
    getCollaboratorPermission,
    inviteCollaborator
} = require('../services/githubCollaboratorService');
const grantRepositoryAccess = async (req, res) => {
    try {

        const problem = await Problem.findById(req.params.id);

        if (!problem) {
            return res.status(404).json({
                success: false,
                message: 'Problem not found'
            });
        }

        if (String(problem.askerId) !== String(req.user.id)) {
            return res.status(403).json({
                success: false,
                message: 'Only the problem owner can grant access'
            });
        }

        if (problem.status !== STATUS.IN_DISCUSSION) {
            return res.status(400).json({
                success: false,
                message: 'Problem must be in discussion'
            });
        }

        if (!problem.helperId) {
            return res.status(400).json({
                success: false,
                message: 'No helper assigned'
            });
        }

        if (problem.githubAccess?.invitationId) {
            return res.status(409).json({
                success: false,
                message: 'Invitation already sent'
            });
        }

        const helper = await User.findById(problem.helperId);

        if (
            !helper ||
            !helper.githubConnected ||
            !helper.githubUsername ||
            !helper.githubId
        ) {
            return res.status(400).json({
                success: false,
                message: 'Helper must connect GitHub'
            });
        }

        // Revalidate repository access
        const repository = await validateRepository(
            req.user.id,
            problem.githubRepository.installationId,
            problem.githubRepository.repositoryId
        );

        const asker = await User.findById(req.user.id);

        if (
            !asker?.githubUsername ||
            repository.owner.toLowerCase() !==
            asker.githubUsername.toLowerCase()
        ) {
            return res.status(403).json({
                success: false,
                message: 'Only personal repository owners can grant access'
            });
        }

        const permission = await getCollaboratorPermission(
            repository,
            helper.githubUsername
        );

        // Helper already has sufficient access
        if (permission === 'write' || permission === 'admin') {

            problem.githubAccess = {
                invitationId: null,
                githubUserId: helper.githubId,
                githubUsername: helper.githubUsername,
                grantedBySolvify: false
            };

            problem.status = STATUS.ACTIVE_CODING;
            problem.codingStartedAt = new Date();

            await problem.save();

            return res.status(200).json({
                success: true,
                message: 'Helper already has repository access',
                problem
            });
        }

        // Do not modify existing lower-level access
        if (permission !== 'none') {
            return res.status(409).json({
                success: false,
                message: 'Update existing helper permissions on GitHub first'
            });
        }

        // Send invitation
        const invitation = await inviteCollaborator(
            repository,
            helper.githubUsername
        );

        if (!invitation.invitationCreated) {
            return res.status(409).json({
                success: false,
                message: 'Repository access changed. Please verify access.'
            });
        }

        problem.githubAccess = {
            invitationId: invitation.invitationId,
            invitationUrl: invitation.invitationUrl,
            githubUserId: helper.githubId,
            githubUsername: helper.githubUsername,
            grantedBySolvify: true
        };

        await problem.save();

        return res.status(200).json({
            success: true,
            message: 'GitHub invitation sent successfully',
            problem
        });

    } catch (err) {

        console.error(
            'Unable to grant repository access:',
            err.message
        );

        if (err.code === 'REPOSITORY_ACCESS_DENIED') {
            return res.status(403).json({
                success: false,
                message: 'Repository access denied'
            });
        }

        if (err.code === 'GITHUB_RECONNECT_REQUIRED') {
            return res.status(409).json({
                success: false,
                message: 'Reconnect your GitHub account'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Unable to grant repository access'
        });
    }
};
const verifyRepositoryAccess = async (req, res) => {
    try {
        const problem = await Problem.findById(req.params.id);

        if (!problem) {
            return res.status(404).json({
                success: false,
                message: 'Problem not found'
            });
        }

        const isAsker =
            String(problem.askerId) === String(req.user.id);

        const isHelper =
            String(problem.helperId) === String(req.user.id);

        if (!isAsker && !isHelper) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        if (problem.status !== STATUS.IN_DISCUSSION) {
            return res.status(400).json({
                success: false,
                message: 'Problem must be in discussion'
            });
        }

        if (!problem.githubAccess?.invitationId) {
            return res.status(400).json({
                success: false,
                message: 'Invitation has not been sent'
            });
        }

        const helper = await User.findById(problem.helperId);

        if (
            !helper?.githubConnected ||
            helper.githubId !== problem.githubAccess.githubUserId ||
            helper.githubUsername !== problem.githubAccess.githubUsername
        ) {
            return res.status(409).json({
                success: false,
                message: 'Helper GitHub account has changed'
            });
        }

        const permission = await getCollaboratorPermission(
            problem.githubRepository,
            problem.githubAccess.githubUsername
        );

        if (permission !== 'write' && permission !== 'admin') {
            return res.status(409).json({
                success: false,
                message: 'The invitation has not been accepted yet. Accept it on GitHub, then verify repository access again.'
            });
        }

        const updatedProblem = await Problem.findOneAndUpdate(
            {
                _id: problem._id,
                status: STATUS.IN_DISCUSSION,
                helperId: problem.helperId,
                'githubAccess.invitationId':
                    problem.githubAccess.invitationId
            },
            {
                $set: {
                    status: STATUS.ACTIVE_CODING,
                    codingStartedAt: new Date()
                }
            },
            { new: true }
        );

        if (!updatedProblem) {
            return res.status(409).json({
                success: false,
                message: 'Problem status has changed'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Repository access verified'
        });

    } catch (err) {
        console.error(err.message);

        return res.status(500).json({
            success: false,
            message: 'Unable to verify repository access'
        });
    }
};
const verifyAccessRemoval = async (req, res) => {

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

        if (
            String(problem.askerId) !==
            String(req.user.id)
        ) {

            return res.status(403).json({
                success: false,
                message: 'Only the problem owner can verify removal'
            });

        }

        if (problem.status !== STATUS.COMPLETED) {

            return res.status(409).json({
                success: false,
                message: 'Problem is not completed'
            });

        }

        if (
            problem.githubAccess?.cleanupStatus !==
            'PENDING'
        ) {

            return res.status(200).json({
                success: true,
                message: 'No pending access cleanup',
                problem
            });

        }

        const helper = await User.findById(
            problem.helperId
        );

        if (

            !helper?.githubConnected ||

            String(helper.githubId) !==
                String(problem.githubAccess.githubUserId) ||

            helper.githubUsername !==
                problem.githubAccess.githubUsername

        ) {

            return res.status(409).json({
                success: false,
                message: 'Helper GitHub identity changed. Review access manually.'
            });

        }

        const permission =
            await getCollaboratorPermission(

                problem.githubRepository,

                problem.githubAccess.githubUsername

            );

        if (permission !== 'none') {
            return res.status(200).json({
                success: true,
                message: 'The developer still has access to your repository. Please remove their collaborator permissions on GitHub before verifying again.',
                problem
            });

        }

        const updatedProblem =
            await Problem.findOneAndUpdate(

                {
                    _id: problem._id,
                    status: STATUS.COMPLETED,
                    'githubAccess.cleanupStatus': 'PENDING'
                },

                {
                    $set: {
                        'githubAccess.cleanupStatus':
                            'REMOVED',

                        'githubAccess.revokedAt':
                            new Date()
                    }
                },

                {
                    new: true
                }

            );

        return res.status(200).json({
            success: true,
            message: 'Access removal verified',
            problem: updatedProblem ||
                await Problem.findById(problem._id)
        });

    } catch (err) {

        console.error(
            'Access cleanup verification error:',
            err.message
        );

        return res.status(500).json({
            success: false,
            message: 'Unable to verify access removal'
        });

    }

};
module.exports = {
    grantRepositoryAccess,
    verifyRepositoryAccess,verifyAccessRemoval
};