const { Router } = require('express');
const transactionController = require('../controllers/transaction.controller');
const authMiddleware = require('../middleware/auth.middleware');

const transactionRouter = Router();

/**
 * @route POST /api/transactions
 * @desc Create a new transaction
 * @access Public
 */
transactionRouter.post('/', authMiddleware.authMiddleware, transactionController.createTransactionController);

module.exports = transactionRouter;