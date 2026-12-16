const User = require('../models/user.js');
const Problem = require('../models/problem.js');
const STATUS = require('../constants/problemStatus');

const {
    validateRepository
} = require('../services/githubInstallationService');

const {
    canAccessWorkspace
} = require('../utils/workspaceAccess');
const createProblem = async (req, res) => {
    try {
        const {
            title,
            description,
            tags,
            repositoryId,
            installationId
        } = req.body;

        if (!title || !description) {
            return res.status(400).json({
                success: false,
                message: 'Title and description are required'
            });
        }

        if (
            !Number.isSafeInteger(repositoryId) ||
            repositoryId <= 0 ||
            !Number.isSafeInteger(installationId) ||
            installationId <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: 'Select a valid GitHub repository'
            });
        }

        const repository = await validateRepository(
            req.user.id,
            installationId,
            repositoryId
        );

        const problem = await Problem.create({
            title,
            description,
            tags,
            askerId: req.user.id,
            githubRepository: repository,
            status: STATUS.OPEN
        });

        return res.status(201).json({
            success: true,
            message: 'Problem created successfully',
            problem
        });

    } catch (error) {

        if (error.code === 'REPOSITORY_ACCESS_DENIED') {
            return res.status(403).json({
                success: false,
                message: error.message
            });
        }

        if (error.code === 'GITHUB_RECONNECT_REQUIRED') {
            return res.status(409).json({
                success: false,
                message: 'Reconnect your GitHub account'
            });
        }

        if (error.name === 'ValidationError') {
            return res.status(400).json({
                success: false,
                message: 'Invalid problem details'
            });
        }

        console.error('Problem creation failed:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Unable to create problem'
        });
    }
};




const getProblemById = async (req, res) => {
    try {
        const problem = await Problem.findById(req.params.id);

        if (!problem) {
            return res.status(404).json({
                success: false,
                message: "Problem not found"
            });
        }

        const isAsker =
            problem.askerId.toString() === req.user.id;

        const hasWorkspaceAccess =
            canAccessWorkspace(problem, req.user.id);

        if (
            problem.status !== STATUS.OPEN &&
            !isAsker &&
            !hasWorkspaceAccess
        ) {
            return res.status(403).json({
                success: false,
                message: "Access denied"
            });
        }

        const author = await User.findById(problem.askerId)
            .select("_id username reputation");
        const result = problem.toObject();
        result.author = author
            ? {
                _id: author._id,
                username: author.username,
                reputation: author.reputation
            }
            : null;
        result.isPending = (problem.pendingRequests || []).some(
            userId => String(userId) === String(req.user.id)
        );

        result.isRejected = (problem.rejectedHelpers || []).some(
            userId => String(userId) === String(req.user.id)
        );

        if (!isAsker) {
            delete result.pendingRequests;
            delete result.rejectedHelpers;

            if (!hasWorkspaceAccess) {
                delete result.githubRepository;
            }
        }

        return res.status(200).json({
            success: true,
            problem: result
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: "Unable to fetch problem"
        });
    }
};
const deleteProblem = async (req, res) => {
    try {
        const problem = await Problem.findById(req.params.id);

        if (!problem) {
            return res.status(404).json({
                success: false,
                message: "Problem not found"
            });
        }

        if (problem.askerId.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to delete this problem"
            });
        }

        if (problem.status !== "OPEN") {
            return res.status(400).json({
                success: false,
                message: "Only open problems can be deleted"
            });
        }

        // Delete only if the problem is still OPEN.
        const deletedProblem = await Problem.findOneAndDelete({
            _id: problem._id,
            askerId: req.user.id,
         status: STATUS.OPEN,
        });

        if (!deletedProblem) {
            return res.status(400).json({
                success: false,
                message: "Problem has already been changed or deleted"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Problem deleted successfully"
        });
    } catch (err) {
        console.error("Error deleting problem:", err.message);

        return res.status(500).json({
            success: false,
            message: "Unable to delete problem"
        });
    }
};

    
const resolveProblem = async (req, res) => {
    return res.status(409).json({
        success: false,
        message: "Problem completion requires a merged pull request"
    });
};
const reopenProblem = async (req, res) => {
    return res.status(409).json({
        success: false,
        message: "Reopening collaborations is currently unavailable"
    });
};
const getOpenProblems = async (req, res) => {
    try {
        const { search, tag } = req.query;

        const filter = {
            askerId: {
                $ne: req.user.id
            },
            status: STATUS.OPEN
        };

        const escapeRegex = (value) =>
            value.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

        if (
            typeof search === "string" &&
            search.trim()
        ) {
            const keyword = escapeRegex(
                search.trim().slice(0, 100)
            );

            filter.$or = [
                {
                    title: {
                        $regex: keyword,
                        $options: "i"
                    }
                },
                {
                    description: {
                        $regex: keyword,
                        $options: "i"
                    }
                }
            ];
        }

        if (
            typeof tag === "string" &&
            tag.trim()
        ) {
            filter.tags = {
                $regex: `^${escapeRegex(
                    tag.trim().slice(0, 30)
                )}$`,
                $options: "i"
            };
        }

        const problems = await Problem.find(filter)
            .select(
                "-githubRepository -pendingRequests -rejectedHelpers"
            )
            .sort({ createdAt: -1 });
        const authors = await User.find({
            _id: { $in: problems.map((problem) => problem.askerId) }
        }).select("_id username reputation");
        const authorsById = new Map(
            authors.map((author) => [String(author._id), author])
        );
        const problemsWithAuthors = problems.map((problem) => {
            const author = authorsById.get(String(problem.askerId));
            const result = problem.toObject();

            result.author = author
                ? {
                    _id: author._id,
                    username: author.username,
                    reputation: author.reputation
                }
                : null;

            return result;
        });

        return res.status(200).json({
            success: true,
            problems: problemsWithAuthors
        });

    } catch (err) {
        console.error(
            "Error fetching problems:",
            err.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to fetch problems"
        });
    }
};
const getProblemsPostedByMe = async (req, res) => {
    try {
        const problems = await Problem.find({
            askerId: req.user.id,
            status: STATUS.OPEN
        });

        return res.status(200).json({
            success: true,
            problems
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error fetching posted problems"
        });
    }
};
module.exports = {createProblem,getOpenProblems,getProblemsPostedByMe,
    getProblemById,deleteProblem,resolveProblem,reopenProblem
}