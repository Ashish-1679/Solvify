const User = require("../models/user");
const Problem = require("../models/problem");
const STATUS = require("../constants/problemStatus");

const PROFILE_FIELDS =
    "username bio skills reputation githubUsername githubConnected";

// Get logged-in user's profile
const getMyProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .select(PROFILE_FIELDS);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const completedCollaborations =
            await Problem.countDocuments({
                helperId: user._id,
                status: STATUS.COMPLETED
            });

        return res.status(200).json({
            success: true,
            profile: {
                ...user.toObject(),
                completedCollaborations
            }
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: "Unable to fetch profile"
        });
    }
};

// Get another developer's public profile
const getUserProfile = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!/^[0-9a-fA-F]{24}$/.test(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID"
            });
        }

        const user = await User.findById(userId)
            .select(PROFILE_FIELDS);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const completedCollaborations =
            await Problem.countDocuments({
                helperId: user._id,
                status: STATUS.COMPLETED
            });

        return res.status(200).json({
            success: true,
            profile: {
                ...user.toObject(),
                completedCollaborations
            }
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: "Unable to fetch profile"
        });
    }
};

// Update logged-in user's profile
const updateMyProfile = async (req, res) => {
    try {
        const { bio, skills } = req.body;

        if (
            typeof bio !== "string" ||
            bio.trim().length > 300
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid bio"
            });
        }

        if (
            !Array.isArray(skills) ||
            skills.length > 15 ||
            skills.some(skill =>
                typeof skill !== "string" ||
                !skill.trim() ||
                skill.trim().length > 30
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid skills"
            });
        }

        const normalizedSkills = [
            ...new Set(
                skills.map(skill =>
                    skill.trim().toLowerCase()
                )
            )
        ];

        const user = await User.findByIdAndUpdate(
            req.user.id,
            {
                $set: {
                    bio: bio.trim(),
                    skills: normalizedSkills
                }
            },
            {
                new: true,
                runValidators: true
            }
        ).select(PROFILE_FIELDS);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            profile: user
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: "Unable to update profile"
        });
    }
};

module.exports = {
    getMyProfile,
    getUserProfile,
    updateMyProfile
};