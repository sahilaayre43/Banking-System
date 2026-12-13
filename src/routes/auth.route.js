const express = require('express');
const authController = require('../controllers/auth.controller');
const router = express.Router();

/**
 * @route POST /api/auth/register
 * @desc Register a new user
 */
router.post("/register", authController.registerUser);

/**
 * @route POST /api/auth/login
 * @desc Login a user
 */
router.post("/login", authController.loginUser);

/**
 * - POST /api/auth/logout
 */
router.post("/logout", authController.logoutUser)

module.exports = router;