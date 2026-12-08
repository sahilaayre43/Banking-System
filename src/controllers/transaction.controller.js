const transactionModel = require('../models/transaction');
const accountModel = require('../models/account');
const ledgerModel = require('../models/ledger');

async function createTransactionController(req, res) {
    const { fromAccount, toAccount, amount, idempotencyKey } = req.body;
    
    if (!fromAccount || !toAccount || !amount || !idempotencyKey) {
        return res.status(400).json({ message: 'From account, to account, amount, and idempotency key are required' });
    }

    const fromUserAccount = await accountModel.findOne({ _id: fromAccount});

    const toUserAccount = await accountModel.findOne({ _id: toAccount });

    if (!fromUserAccount || !toUserAccount) {
        return res.status(404).json({ message: 'One or both accounts not found' });
    }

    const isTransactionAlreadyExists = await transactionModel.findOne({ idempotencyKey: idempotencyKey });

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

    const balance = await fromUserAccount.getBalance();

    if (balance < amount) {
        return res.status(400).json({ message: `Insufficient balance in the from account, your current balance is ${balance}. Requested amount is ${amount}` });
    }


    const session = await transactionModel.startSession();
    session.startTransaction();

    const transaction = new transactionModel.create({
        fromAccount,
        toAccount,
        amount,
        idempotencyKey,
        status: 'PENDING'
    }, { session });

    const creditLedgerEntry = new ledgerModel.create({
        account: toAccount,
        type: 'CREDIT',
        amount,
        transaction: transaction._id
    }, { session });

    const debitLedgerEntry = new ledgerModel.create({
        account: fromAccount,
        type: 'DEBIT',
        amount,
        transaction: transaction._id
    }, { session });

    transaction.status = 'COMPLETED';

    await emailService.sendTransactionEmail(req.user.email, req.user.name, amount, fromAccount, toAccount);

    return res.status(201).json({ message: 'Transaction completed successfully', transaction });

}

module.exports = {
    createTransactionController
};
