const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {
    try {
        const authorization = req.headers.authorization;

        if (!authorization?.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        const token = authorization.slice(7).trim();

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            {
                algorithms: ["HS256"],
                maxAge: "7d"
            }
        );

        if (
            typeof decoded.userId !== "string" ||
            !/^[0-9a-fA-F]{24}$/.test(decoded.userId)
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid token"
            });
        }

        req.user = {
            id: decoded.userId
        };

        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token"
        });
    }
};

module.exports = authMiddleware;