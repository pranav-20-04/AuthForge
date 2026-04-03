import jwt from "jsonwebtoken";
import { redisClient } from "../app.js";
import { clearCsrfToken, createCsrfToken } from "../middlewares/csrfProtection";
import crypto from "crypto";

const createToken = async (id, res) => {
    const sessionId = crypto.randomBytes(16).toString("hex");

    const accessToken = jwt.sign({ id, sessionId }, process.env.JWT_SECRET, {
        expiresIn: "10m",
    });

    const refreshToken = jwt.sign({ id, sessionId }, process.env.JWT_SECRET, {
        expiresIn: "7d",
    });

    const refreshTokenKey = `refreshToken:${id}`;
    const activeSessionKey = `activeSession:${id}`;
    const sessionDataKey = `session:${sessionId}`;

    const existingSessionId = await redisClient.get(activeSessionKey); 

    if (existingSessionId) {
        
        await redisClient.del(`refreshToken:${id}`);
        await clearCsrfToken(id, res);
        await redisClient.del(`session:${existingSessionId}`);
    }

    const sessionData = {
        refreshToken,
        sessionId,
        createdAt: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
    };

    await redisClient.setEx(
        sessionDataKey,
        7 * 24 * 60 * 60,
        JSON.stringify(sessionData)
    );

    await redisClient.setEx(activeSessionKey, 7 * 24 * 60 * 60, sessionId);

    await redisClient.setEx(refreshTokenKey, 7 * 24 * 60 * 60, refreshToken);

    const csrfToken = await createCsrfToken(id, res);

    return { accessToken, refreshToken, csrfToken, sessionId };
};

export const verifyRefreshToken = async (refreshToken) => {
    try {
        const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);

        const storedRefreshToken = await redisClient.get(
            `refreshToken:${decoded.id}`
        );

        if (storedRefreshToken !== refreshToken) {
            throw new Error("Invalid refresh token");
        }

        const activeSessionId = await redisClient.get(
            `activeSession:${decoded.id}`
        );

        if (activeSessionId !== decoded.sessionId) {
            throw new Error("Session has been invalidated");
        }

        const rawSession = await redisClient.get(
            `session:${decoded.sessionId}`
        );

        if (!rawSession) {
            throw new Error("Session data not found");
        }

        
        const sessionData = JSON.parse(rawSession);

        
        sessionData.lastActivity = new Date().toISOString();

        await redisClient.setEx(
            `session:${decoded.sessionId}`,
            7 * 24 * 60 * 60,
            JSON.stringify(sessionData)
        );

        return decoded;
    } catch (error) {
        console.log("Error verifying refresh token:", error.message);
        return null;
    }
};

export const isSessionActive = async (id, sessionId) => {
    const activeSessionId = await redisClient.get(`activeSession:${id}`);
    return activeSessionId === sessionId;
};

const revokerefreshToken = async (id, res) => {
    const activeSessionId = await redisClient.get(`activeSession:${id}`);

    if (activeSessionId) {
        await redisClient.del(`session:${activeSessionId}`);
        await redisClient.del(`activeSession:${id}`);
    }

    await redisClient.del(`refreshToken:${id}`);
    await clearCsrfToken(id, res);
};

export { createToken, revokerefreshToken };