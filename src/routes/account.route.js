const express = require("express");
const { authMiddleware } = require("../middleware/auth.middleware");
const accountController = require("../controllers/account.controller");

const router = express.Router();

/**
 * @route POST /api/accounts
 * @desc Create a new account for the authenticated user
 * protected route, requires authentication
 */

router.post("/", authMiddleware, accountController.createAccountController);

/**
 * @route GET /api/accounts
 * @desc Get all accounts for the authenticated user
 * protected route, requires authentication
 */
router.get("/", authMiddleware, accountController.getUserAccountsController);

/**
 * @route GET /api/accounts/balance/:accountId
 * @desc Get the balance of a specific account
 * protected route, requires authentication
 */
router.get("/balance/:accountId", authMiddleware, accountController.getAccountBalanceController);

module.exports = router