const mongoose = require('mongoose');

const Problem = require('../models/problem');
const User = require('../models/user');
const STATUS = require('../constants/problemStatus');

const REPUTATION_REWARD = 1;

const completeProblem = async (
    problemId,
    pullRequestId
) => {

    const session = await mongoose.startSession();

    try {

        await session.withTransaction(async () => {

            const problem = await Problem.findOne({
                _id: problemId,
                status: STATUS.PR_SUBMITTED,
                'githubPR.pullRequestId':
                    String(pullRequestId)
            }).session(session);

            if (!problem) {
                return;
            }

            const updatedProblem =
                await Problem.findOneAndUpdate(

                    {
                        _id: problemId,
                        status: STATUS.PR_SUBMITTED,
                        helperId: problem.helperId,
                        'githubPR.pullRequestId':
                            String(pullRequestId)
                    },

                    {
                        $set: {
                            status: STATUS.COMPLETED,

                            completedAt: new Date(),

                            'githubAccess.cleanupStatus':
                                problem.githubAccess
                                    ?.grantedBySolvify
                                    ? 'PENDING'
                                    : 'NOT_REQUIRED'
                        }
                    },

                    {
                        new: true,
                        session,
                        runValidators: true
                    }
                );

            if (!updatedProblem) {
                return;
            }

            const result = await User.updateOne(

                {
                    _id: updatedProblem.helperId
                },

                {
                    $inc: {
                        reputation: REPUTATION_REWARD
                    }
                },

                {
                    session
                }
            );

            if (result.matchedCount !== 1) {
                throw new Error(
                    'Unable to update helper reputation'
                );
            }

        });

        return await Problem.findById(problemId);

    } finally {

        await session.endSession();

    }
};

module.exports = {
    completeProblem
};