const transactionModel = require('../models/transaction');
const accountModel = require('../models/account');
const ledgerModel = require('../models/ledger');
const userModel = require('../models/user');
const emailService = require('../services/email.service');

class TransactionRejectedError extends Error {
    constructor(statusCode, message) {
        super(message);
        this.statusCode = statusCode;
    }
}

async function createTransactionController(req, res) {
    const { fromAccount, toAccount, amount, idempotencyKey } = req.body;

    if (!fromAccount || !toAccount || !idempotencyKey || typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({ message: 'From account, to account, a positive amount, and idempotency key are required' });
    }

    const fromUserAccount = await accountModel.findOne({ _id: fromAccount, user: req.user._id });

    const toUserAccount = await accountModel.findOne({ _id: toAccount });

    if (!fromUserAccount || !toUserAccount) {
        return res.status(404).json({ message: 'One or both accounts not found' });
    }

    const isTransactionAlreadyExists = await transactionModel.findOne({ idempotencyKey });

    if (isTransactionAlreadyExists) {
        if (isTransactionAlreadyExists.status === 'COMPLETED') {
            return res.status(409).json({ message: 'Transaction completed', transaction: isTransactionAlreadyExists });
        }
        if (isTransactionAlreadyExists.status === 'FAILED') {
            return res.status(409).json({ message: 'Transaction failed' });
        }
        if (isTransactionAlreadyExists.status === 'PENDING') {
            return res.status(409).json({ message: 'Transaction is pending' });
        }
        if (isTransactionAlreadyExists.status === 'REVERSED') {
            return res.status(409).json({ message: 'Transaction reversed' });
        }
    }

    if (fromUserAccount.status !== 'ACTIVE' || toUserAccount.status !== 'ACTIVE') {
        return res.status(400).json({ message: 'One or both accounts are not active' });
    }

    let transaction;
    let recipientUser;
    const session = await transactionModel.startSession();

    try {
        await session.withTransaction(async () => {
            const lockResult = await accountModel.updateOne(
                { _id: fromAccount, user: req.user._id, status: 'ACTIVE' },
                { $inc: { transferLockVersion: 1 } },
                { session }
            );

            if (lockResult.matchedCount !== 1) {
                throw new TransactionRejectedError(409, 'Sender account changed or is no longer active; please retry');
            }

            const activeDestination = await accountModel.findOne({
                _id: toAccount,
                status: 'ACTIVE'
            }).session(session);

            if (!activeDestination) {
                throw new TransactionRejectedError(400, 'The destination account is not active');
            }

            recipientUser = await userModel.findById(activeDestination.user).session(session);
            if (!recipientUser) {
                throw new TransactionRejectedError(404, 'Destination account owner not found');
            }

            const balance = await fromUserAccount.getBalance(session);
            if (balance < amount) {
                throw new TransactionRejectedError(
                    400,
                    `Insufficient balance in the from account, your current balance is ${balance}. Requested amount is ${amount}`
                );
            }

            [ transaction ] = await transactionModel.create([{
                fromAccount,
                toAccount,
                amount,
                idempotencyKey,
                status: 'PENDING'
            }], { session });

            await ledgerModel.create([
                {
                    account: fromAccount,
                    type: 'DEBIT',
                    amount,
                    transaction: transaction._id
                },
                {
                    account: toAccount,
                    type: 'CREDIT',
                    amount,
                    transaction: transaction._id
                }
            ], { session, ordered: true });

            transaction.status = 'COMPLETED';
            await transaction.save({ session });
        });
    } catch (error) {
        if (error instanceof TransactionRejectedError) {
            return res.status(error.statusCode).json({ message: error.message });
        }
        if (error.code === 11000) {
            return res.status(409).json({ message: 'A transaction with this idempotency key already exists' });
        }
        throw error;
    } finally {
        await session.endSession();
    }

    emailService.sendTransactionEmail(req.user.email, req.user.name, amount, fromAccount, toAccount)
        .catch((error) => {
            console.error(`Transaction ${transaction._id} completed, but the sender notification failed:`, error);
        });

    if (recipientUser.email !== req.user.email) {
        emailService.sendTransactionReceivedEmail(recipientUser.email, recipientUser.name, amount, fromAccount, toAccount)
            .catch((error) => {
                console.error(`Transaction ${transaction._id} completed, but the recipient notification failed:`, error);
            });
    }

    return res.status(201).json({ message: 'Transaction completed successfully', transaction });

}

async function createSystemInitialFundsTransaction(req, res) {
    const { toAccount, amount, idempotencyKey } = req.body;

    if (!toAccount || !idempotencyKey || typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({ message: 'To account, a positive amount, and idempotency key are required' });
    }

    const existingTransaction = await transactionModel.findOne({ idempotencyKey });
    if (existingTransaction) {
        return res.status(409).json({ message: 'A transaction with this idempotency key already exists' });
    }

    const toUserAccount = await accountModel.findOne({ _id: toAccount });

    if (!toUserAccount) {
        return res.status(404).json({ message: 'To account not found' });
    }

    if (toUserAccount.status !== 'ACTIVE') {
        return res.status(400).json({ message: 'The destination account is not active' });
    }

    const fromUserAccount = await accountModel.findOne({ user: req.user._id, status: 'ACTIVE' });

    if (!fromUserAccount) {
        return res.status(404).json({ message: 'System account not found' });
    }

    const session = await transactionModel.startSession();
    let transaction;

    try {
        await session.withTransaction(async () => {
            [ transaction ] = await transactionModel.create([{
                fromAccount: fromUserAccount._id,
                toAccount,
                amount,
                idempotencyKey,
                status: 'PENDING'
            }], { session });

            await ledgerModel.create([
                {
                    account: fromUserAccount._id,
                    type: 'DEBIT',
                    amount,
                    transaction: transaction._id
                },
                {
                    account: toAccount,
                    type: 'CREDIT',
                    amount,
                    transaction: transaction._id
                }
            ], { session, ordered: true });

            transaction.status = 'COMPLETED';
            await transaction.save({ session });
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: 'A transaction with this idempotency key already exists' });
        }
        throw error;
    } finally {
        await session.endSession();
    }

    return res.status(201).json({ message: 'System initial funds transaction completed successfully', transaction });
}

module.exports = {
    createTransactionController,
    createSystemInitialFundsTransaction
};
