import tryCatch from "../middlewares/tryCatch.js";
import jwt from "jsonwebtoken";
import sanitize from "mongo-sanitize";
import { redisClient } from "../app.js";
import {
    loginUserSchema,
    registerUserSchema,
} from "../config/zodValidation.js";
import { getVerifyEmailHtml, getOtpHtml } from "../config/html.js";
import userModel from "../models/user.model.js";
import bcrypt from "bcrypt";
import crypto from "crypto";
import sendMail from "../config/mail.js";
import { createToken, revokerefreshToken } from "../config/createToken.js";



export const registerUser = tryCatch(async (req, res) => {
    

    console.log(`Debug1: Received registration request with body: ${JSON.stringify(req.body)}`);
    const santitizedBody = sanitize(req.body);

    const validatedData = registerUserSchema.safeParse(santitizedBody);

    if (!validatedData.success) {
        
        console.log(validatedData.error.issues);

        const formattedErrors = {};

        validatedData.error.issues.forEach((err) => {
        
            const field = err.path[0];

            if (!formattedErrors[field]) {
                formattedErrors[field] = [];
            }

            formattedErrors[field].push(err.message);
        });

        return res.status(400).json({
            message: "Invalid data",
            errors: formattedErrors,
        });
    }

    const { username, email, password } = validatedData.data;

    // redis Part
    const rateLimitKey = `register:${req.ip}:${email}`;

    if (await redisClient.get(rateLimitKey)) {
        return res.status(429).json({
            message: "Too many registration attempts. Please try again later.",
        });
    }

    const isUserExist = await userModel.findOne({ email });

    if (isUserExist) {
        return res.status(400).json({
            message: "User already exists with this email",
        });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const verifyToken = crypto.randomBytes(32).toString("hex");

    console.log(`http://localhost:5173/verify-email/${verifyToken}`)

    const verifyKey = `verify:${verifyToken}`;

    await redisClient.set(
        verifyKey,
        JSON.stringify({ username, email, password: hashedPassword }),
        {
            EX: 300, // 5 minutes
        },
    );

    await sendMail({
        email,
        subject: "Verify Your Email",
        html: getVerifyEmailHtml({ email, token: verifyToken }),
    });

    await redisClient.set(rateLimitKey, "true", {
        EX: 60, // 1 minute
    });

    return res.json({
        message:
            "Registration initiated. Please check your email to verify your account.",
    });
});

export const verifyEmail = tryCatch(async (req, res) => {
    console.log(`DEBUG-VE1: VE STARTED `)
    const { token } = req.params;

    const verifyKey = `verify:${token}`;

    console.log(`DEBUG-VE2: verifyKey: ${verifyKey} Means getting token from params successful `)

    const userData = await redisClient.get(verifyKey);

    console.log(`DEBUG-VE3: userData from redis: ${userData} fetched successfully from redis`)

    if (!userData) {
        return res.status(400).json({
            message: "Invalid or expired verification token",
        });
    }

    await redisClient.del(verifyKey);

    const { username, email, password } = JSON.parse(userData);

    console.log(`DEBUG-VE4: Parsed userData: username: ${username}, email: ${email} `)

    const newUser = await userModel.create({
        username,
        email,
        password,
    });

    console.log(`DEBUG-VE5: New user created with ID: ${newUser._id} added in database successfully`)


    return res.json({
        message: "Email verified successfully. Your account has been created.",
        user: {
            id: newUser._id,
            username: newUser.username,
            email: newUser.email,
        },
    });
});

export const loginUser = tryCatch(async (req, res) => {
    const santitizedBody = sanitize(req.body);

    const validatedData = loginUserSchema.safeParse(santitizedBody);

    if (!validatedData.success) {
        console.log(validatedData.error.issues);

        const formattedErrors = {};

        validatedData.error.issues.forEach((err) => {
            const field = err.path[0];

            if (!formattedErrors[field]) {
                formattedErrors[field] = [];
            }

            formattedErrors[field].push(err.message);
        });

        return res.status(400).json({
            message: "Invalid data",
            errors: formattedErrors,
        });
    }

    const { email, password } = validatedData.data;

    const rateLimitKey = `login:${req.ip}:${email}`;

    if (await redisClient.get(rateLimitKey)) {
        return res.status(429).json({
            message: "Too many login attempts. Please try again later.",
        });
    }

    const user = await userModel.findOne({ email });

    if (!user) {
        return res.status(400).json({
            message: "Invalid email or password",
        });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
        return res.status(400).json({
            message: "Invalid email or password",
        });
    }

    
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    const otpKey = `otp:${email}`;

    await redisClient.set(otpKey, JSON.stringify(otp), {
        EX: 300, // 5 minutes
    });

    const subject = "Your OTP Code";
    console.log(otp);
    const html = getOtpHtml({ email, otp });

    await sendMail({ email, subject, html });

    await redisClient.set(rateLimitKey, "true", {
        EX: 60, // 1 minute
    });

    return res.json({
        message: "OTP sent to your email. Please verify to complete login.",
    });
});


export const verifyOtp = tryCatch(async (req, res) => {

    const { email, otp } = req.body;

    console.log(`Debug: Email: ${email}, OTP: ${otp}`, "step 1 ");

    if (!email || !otp) {
        return res.status(400).json({
            message: "Email and OTP are required",
        });
    }

    const otpKey = `otp:${email}`;
    const storedOtp = await redisClient.get(otpKey);

    if (!storedOtp) {
        return res.status(400).json({
            message: "Invalid or expired OTP",
        });
    }

    console.log(`Debug: Stored OTP: ${storedOtp}`, `Type of stored OTP: ${typeof storedOtp}`, `Type of provided OTP: ${typeof otp}`);

    
    if (JSON.parse(storedOtp) !== otp) {
        return res.status(400).json({
            message: "Invalid OTP",
        });
    }

    await redisClient.del(otpKey);

    const user = await userModel.findOne({ email });

    if (!user) {
        return res.status(400).json({
            message: "User not found",
        });
    }

    
    const { accessToken, refreshToken } = await createToken(user._id, res);

    
    res.cookie("accessToken", accessToken, {
        httpOnly: true,
        secure: false,
        sameSite: "lax",
        maxAge: 10 * 60 * 1000,
    });

    res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: false,
        sameSite: "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.json({
        message: "OTP verified successfully. You are now logged in.",
        user: {
            id: user._id,
            sessionInfo: {
                sessionId: req.sessionId,
                loginTime: new Date().toISOString(),
                csrfToken: req.csrfToken,
            },
            username: user.username,
            email: user.email,
        },
    });
});


export const myProfile = tryCatch(async (req, res) => {

    const userId = req.userId;

    const sessionId = req.sessionId;

const rawSession = await redisClient.get(`session:${sessionId}`);

let sessionInfo = null;

if (rawSession) {
    const sessionData = JSON.parse(rawSession); 

    sessionInfo = {
        sessionId,
        loginTime: sessionData.createdAt,
        lastActivity: sessionData.lastActivity,
        csrfToken: req.csrfToken,
    };
}


    const user = await userModel.findById(userId).select("-password");
    if (!user) {
        return res.status(404).json({
            message: "User not found",
            sessionInfo: sessionInfo,
        });
    }

    return res.json({
        user: {
            id: user._id,
            username: user.username,
            email: user.email,
            sessionInfo: sessionInfo,
        },
    });


});


export const refreshToken = tryCatch(async (req, res) => {
    const oldRefreshToken = req.cookies.refreshToken;

    console.log(`Debug: oldRefreshToken: ${oldRefreshToken}`, `Type of refresh token: ${typeof oldRefreshToken}`, " step 1");

    if (!oldRefreshToken) {
        return res.status(401).json({
            message: "Refresh token not found.",
        });
    }

    try {
        
        const decoded = jwt.verify(
            oldRefreshToken,
            process.env.JWT_SECRET
        );

        if (!decoded) {
            res.clearCookie("accessToken");
            res.clearCookie("refreshToken")
            res.clearCookie("csrfToken");

            return res.status(401).json({
                message: "Session Expired or Invalid. Please log in again.",
            });
        }

        await createToken(decoded.id, decoded.sessionId, res);


        const cachedToken = await redisClient.get(
            `refreshToken:${decoded.id}`
        );

        if (cachedToken !== oldRefreshToken) {
            return res.status(401).json({
                message: "Unauthorized",
            });
        }

        // delete old refresh token (rotation)
        await redisClient.del(`refreshToken:${decoded.id}`);

        const user = await userModel
            .findById(decoded.id)
            .select("-password");

        if (!user) {
            return res.status(401).json({
                message: "Unauthorized",
            });
        }

        
        const { accessToken, refreshToken } = await createToken(user._id, res);

        
        res.cookie("accessToken", accessToken, {
            httpOnly: true,
            secure: true,
            sameSite: "lax",
            maxAge: 10 * 60 * 1000, //time is in ms, 10 minutes
        });

        res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: true,
            sameSite: "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });

        return res.json({
            message: "Token refreshed successfully.",
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
            },
        });
    } catch (error) {
        console.log(error.message);

        return res.status(401).json({
            message: "Unauthorized",
        });
    }
});



export const logoutUser = tryCatch(async (req, res) => {
    const userId = req.userId;
    console.log(`Debug: Logging out user with ID: ${userId}`);

    await revokerefreshToken(userId, res);

    res.clearCookie("accessToken");
    console.log(`DEBUG: cleareaed AccessTOken`);
    res.clearCookie("refreshToken");
    console.log(`DEBUG: cleared RefreshTOken`);
    res.clearCookie("csrfToken");
    console.log(`DEBUG: cleared csrfToken`);

    await redisClient.del(`user:${userId}`);
    console.log("DEBUG: lcleared user from redis");
    return res.json({
        message: "Logged out successfully.",
    });
});

export const refreshCsrfToken = tryCatch(async (req, res) => {


    const userId = req.userId;

    const newCsrfToken = await createCsrfToken(userId, res);

    return res.json({
        message: "CSRF token refreshed successfully.",
        csrfToken: newCsrfToken,
    });

});






