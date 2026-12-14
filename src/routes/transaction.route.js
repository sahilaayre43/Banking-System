const { Router } = require('express');
const transactionController = require('../controllers/transaction.controller');
const authMiddlewares = require('../middleware/auth.middleware');

const transactionRouter = Router();

/**
 * @route POST /api/transactions
 * @desc Create a new transaction
 * @access Private
 */
transactionRouter.post('/', authMiddlewares.authMiddleware, transactionController.createTransactionController);

transactionRouter.post('/system/initial-funds', authMiddlewares.systemAuthMiddleware, transactionController.createSystemInitialFundsTransaction);

module.exports = transactionRouter;