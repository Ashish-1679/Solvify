
const User = require('../models/user.js');
const Problem = require('../models/problem.js');
const STATUS = require('../constants/problemStatus');
const requestToSolve = async (req, res) => {
    try {
        const prob_id = req.params.id;
        const currentUserId = req.user.id;

        const problem = await Problem.findById(prob_id);

        if (!problem) {
            return res.status(404).json({
                success: false,
                message: "Problem Not Found"
            });
        }

        if (problem.askerId.toString() === currentUserId) {
            return res.status(403).json({
                success: false,
                message: "Cannot request on your own problem"
            });
        }

        if (problem.status !== STATUS.OPEN) {
            return res.status(409).json({
                success: false,
                message: "Problem is not OPEN to request"
            });
        }

        // NEW: Check GitHub connection
        const user = await User.findById(currentUserId)
            .select('githubConnected');

        if (!user || !user.githubConnected) {
            return res.status(400).json({
                success: false,
                message: "Connect your GitHub account first"
            });
        }

        // NEW: Conditional atomic update
        const updatedProblem = await Problem.findOneAndUpdate(
            {
                _id: prob_id,
                status: STATUS.OPEN,
                askerId: { $ne: currentUserId },
                rejectedHelpers: { $ne: currentUserId }
            },
            {
                $addToSet: {
                    pendingRequests: currentUserId
                }
            },
            { new: true }
        );

        if (!updatedProblem) {
            return res.status(409).json({
                success: false,
                message: "Unable to submit request"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Request sent successfully"
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: "Error occurred while requesting"
        });
    }
};
const getSentRequests = async (req, res) => {
    try {
        const currentUserId = req.user.id;

        const Requests = await Problem.find({
            pendingRequests: currentUserId,
            status: STATUS.OPEN
        }).select('-githubRepository');

        return res.status(200).json({
            success: true,
            Requests
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: "Error occurred on showing sent req"
        });
    }
};
const getReceivedRequests = async (req, res) => {
    try {
        const currentUserId = req.user.id;
        const problems = await Problem.find({
            askerId: currentUserId,
            status: STATUS.OPEN,
            pendingRequests: { $ne: [] }
        });
        const Requests = [];
        for (const problem of problems) {
            const users = await User.find({
                _id: { $in: problem.pendingRequests }
            }).select("username reputation githubUsername githubConnected");;
            Requests.push({
                problem: problem,
                requestingUsers: users
            });
        }
        return res.status(200).json({
            success: true,
            Requests
        });
    }
    catch (err) {
        return res.status(500).json({
            success: false,
            message: "Error occurred while showing received requests"
        });
    }
};
const acceptRequest = async (req, res) => {
    try {
        const problemId = req.params.id;
        const solverId = req.body.solverId;

        if (!solverId) {
            return res.status(400).json({
                success: false,
                message: "Contributor ID is required"
            });
        }

        const problem = await Problem.findById(problemId);

        if (!problem) {
            return res.status(404).json({
                success: false,
                message: "Problem Not Found"
            });
        }

        if (problem.askerId.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: "Unauthorized to accept"
            });
        }

        if (problem.status !== STATUS.OPEN) {
            return res.status(409).json({
                success: false,
                message: "Problem is not open"
            });
        }

        const isThere = problem.pendingRequests.find(
            id => id.toString() === solverId.toString()
        );

        if (!isThere) {
            return res.status(403).json({
                success: false,
                message: "Unauthorized to accept"
            });
        }

        // NEW: Verify developer's GitHub connection
        const solver = await User.findById(solverId)
            .select('githubConnected');

        if (!solver || !solver.githubConnected) {
            return res.status(400).json({
                success: false,
                message: "Developer must connect GitHub first"
            });
        }

        // NEW: Atomic acceptance
        const updatedProblem = await Problem.findOneAndUpdate(
            {
                _id: problemId,
                askerId: req.user.id,
                status: STATUS.OPEN,
                helperId: null,
                pendingRequests: solverId
            },
            {
                $set: {
                    status: STATUS.IN_DISCUSSION,
                    helperId: solverId,
                    pendingRequests: [],
                    acceptedAt: new Date()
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
                message: "Unable to accept request"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Developer accepted. Fix Room is ready.",
            problem: updatedProblem
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: "Error accepting the request"
        });
    }
};

const rejectRequest = async (req, res) => {
    try {
        const problemId = req.params.id;
        const solverId = req.body.solverId;

        if (!solverId) {
            return res.status(400).json({
                success: false,
                message: "Contributor ID is required"
            });
        }

        const problem = await Problem.findById(problemId);

        if (!problem) {
            return res.status(404).json({
                success: false,
                message: "Problem Not Found"
            });
        }

        if (problem.askerId.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: "Unauthorized to reject"
            });
        }

        if (problem.status !== STATUS.OPEN) {
            return res.status(409).json({
                success: false,
                message: "Problem is not open"
            });
        }

        const updatedProblem = await Problem.findOneAndUpdate(
            {
                _id: problemId,
                askerId: req.user.id,
                status: STATUS.OPEN,
                pendingRequests: solverId
            },
            {
                $pull: {
                    pendingRequests: solverId
                },
                $addToSet: {
                    rejectedHelpers: solverId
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
                message: "Unable to reject request"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Request rejected successfully",
            problem: updatedProblem
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: "Error rejecting the request"
        });
    }
};
module.exports = {requestToSolve,rejectRequest,acceptRequest,getReceivedRequests,getSentRequests};
