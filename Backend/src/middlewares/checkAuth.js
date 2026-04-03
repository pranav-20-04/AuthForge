import jwt from "jsonwebtoken";
import { redisClient } from "../app";
import userModel from "../models/user.model.js";
import { isSessionActive } from "../config/createToken.js";

export const checkAuth = async (req, res, next) => {
    const token = req.cookies.accessToken;
    const csrfToken = req.cookies.csrfToken;

    if (!token) {
        return res.status(401).json({
            message: "Access token not found.",
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (!decoded) {
            return res.status(401).json({
                message: "Unauthorized",
            });
        }

        const sessionActive = await isSessionActive(decoded.id, decoded.sessionId);

        if (!sessionActive) {
            res.clearCookie("accessToken");
            res.clearCookie("refreshToken")
            res.clearCookie("csrfToken");

            return res.status(401).json({
                message: "Session has been invalidated. Please log in again.",
            });
        }

        const cachedUserId = await redisClient.get(`user:${decoded.id}`);

        if (cachedUserId) {
            req.userId = JSON.parse(cachedUserId);
            req.sessionId = decoded.sessionId;
            return next();
        }

        const user = await userModel.findById(decoded.id).select("-password");

        if (!user) {
            return res.status(401).json({
                message: "Unauthorized",
            });
        }

        redisClient.setEx(`user:${decoded.id}`, 3600, JSON.stringify(user._id));

        // set specific id of User in req for future use in controllers
        req.userId = user._id;
        req.sessionId = decoded.sessionId;
        req.csrfToken = csrfToken; // Attach CSRF token to req for future use in controllers

        // using whole user object in req for future use in controllers
        req.user = user;
        next();

    } catch (error) {
        res.status(500).json({
            message: "Internal server error",
            error: error.message,
        });
    }
};

export default checkAuth;