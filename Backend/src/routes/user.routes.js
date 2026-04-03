import express from 'express'
import { registerUser, verifyEmail, loginUser, verifyOtp, refreshToken, logoutUser, myProfile, refreshCsrfToken } from '../controllers/user.controller.js'
import { log } from 'console';
import checkAuth from '../middlewares/checkAuth.js';
import { verifyCsrfToken } from '../middlewares/csrfProtection';

const router = express.Router()

router.post("/register", registerUser);

router.get("/verify-email/:token", verifyEmail); 

router.post("/login", loginUser); 


router.get("/me", checkAuth, myProfile);


router.post("/verifyotp", verifyOtp);


router.post("/refreshtoken", refreshToken);

router.post("/logout", checkAuth, verifyCsrfToken, logoutUser);

router.post("/refresh-csrf", checkAuth, refreshCsrfToken);

export default router;