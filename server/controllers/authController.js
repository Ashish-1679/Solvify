const bcrypt = require("bcryptjs");
const User = require("../models/user");
const jwt = require("jsonwebtoken");

const generateToken = (userId) => {
    return jwt.sign(
        { userId: String(userId) },
        process.env.JWT_SECRET,
        {
            algorithm: "HS256",
            expiresIn: "7d"
        }
    );
};

const signUp = async (req, res) => {
    try {
        const { username, email, password } = req.body || {};

        if (
            typeof username !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !username.trim() ||
            !email.trim()
        ) {
            return res.json({
                success: false,
                message: "Missing or invalid details"
            });
        }

        if (
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.json({
                success: false,
                message: "Invalid password length"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const normalizedUsername = username.trim();

        if (
            normalizedEmail.length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
            normalizedUsername.length > 30
        ) {
            return res.json({
                success: false,
                message: "Invalid username or email"
            });
        }

        const existingUser = await User.findOne({
            $or: [
                { email: normalizedEmail },
                { username: normalizedUsername }
            ]
        });

        if (existingUser) {
            return res.json({
                success: false,
                message: "Username or email already exists"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = await User.create({
            username: normalizedUsername,
            email: normalizedEmail,
            password: hashedPassword
        });

        const token = generateToken(newUser._id);

        return res.json({
            success: true,
            message: "User created successfully",
            token,
            userData: {
                userId: newUser._id,
                username: newUser.username,
                email: newUser.email
            }
        });

    } catch (error) {

        if (error.code === 11000) {
            return res.json({
                success: false,
                message: "Username or email already exists"
            });
        }

        console.error("Signup error:", error.message);

        return res.json({
            success: false,
            message: "Error occurred while signing up"
        });
    }
};

const login = async (req, res) => {
    try {
        const { email, password } = req.body || {};

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.json({
                success: false,
                message: "Invalid credentials"
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select("+password");

        if (!user) {
            return res.json({
                success: false,
                message: "Invalid credentials"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.json({
                success: false,
                message: "Invalid credentials"
            });
        }

        const token = generateToken(user._id);

        return res.json({
            success: true,
            message: "Login successful",
            token,
            userData: {
                userId: user._id,
                username: user.username,
                email: user.email
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);

        return res.json({
            success: false,
            message: "Error occurred while logging in"
        });
    }
};

const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .select(
                "username email reputation bio skills githubUsername githubConnected"
            );

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.json({
            success: true,
            userData: user
        });

    } catch (error) {
        console.error("Get user error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Error fetching user details"
        });
    }
};

module.exports = {
    login,
    signUp,
    getMe
};