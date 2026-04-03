import crypto from 'crypto';
import { redisClient } from '../app.js';


export const createCsrfToken = async (userId, res) => {
    const csrfToken = crypto.randomBytes(32).toString('hex');

    
    await redisClient.set(`csrf:${userId}`, csrfToken, 'EX', 60 * 60);

    
    res.cookie('csrfToken', csrfToken, {
        httpOnly: false, // Allow client-side JavaScript to read the cookie
        secure: true,
        sameSite: 'strict',
        maxAge: 60 * 60 * 1000, // 1 hour
    });

    return csrfToken;
};


export const verifyCsrfToken = async (req, res, next) => {
    const csrfTokenFromCookie = req.cookies.csrfToken;
    const userId = req.userId;

    try {

        if (req.method === 'GET') {
            return next();
        }

        const clientToken = req.headers['x-csrf-token'] || req.headers['x-xsrf-token'] || req.headers['csrf-token'] || req.headers['xsrf-token'];

        if (!csrfTokenFromCookie || !clientToken) {
            return res.status(403).json({
                message: 'CSRF token missing',
                code: "CSRF_TOKEN_MISSING"
            });
        }

        const storedToken = await redisClient.get(`csrf:${userId}`);

        if (!storedToken) {
            return res.status(403).json({
                message: 'Invalid CSRF token or token expired',
                code: "CSRF_TOKEN_OR_EXPIRED"
            });
        }

        if (storedToken !== clientToken) {
            return res.status(403).json({
                message: 'Invalid CSRF token',
                code: "CSRF_TOKEN_INVALID"
            });
        }

        

        next();
    } catch (error) {
        console.error('CSRF token verification error:', error.message);
        return res.status(500).json({ message: 'csrf token verification failed', code: "CSRF_TOKEN_VERIFICATION_FAILED" });
    }
};

export const clearCsrfToken = async (userId, res) => {
    await redisClient.del(`csrf:${userId}`);
}

export const refreshCsrfToken = async (userId, res) => {
    await clearCsrfToken(userId, res);
    return await createCsrfToken(userId, res);
}