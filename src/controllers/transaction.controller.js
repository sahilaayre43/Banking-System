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

    let transaction;

    try {

    const session = await transactionModel.startSession();
    session.startTransaction();

    transaction = (await transactionModel.create([ {
        fromAccount,
        toAccount,
        amount,
        idempotencyKey,
        status: 'PENDING'
    }], { session }))[0];

    const debitLedgerEntry = new ledgerModel.create([{
        account: fromAccount,
        type: 'DEBIT',
        amount,
        transaction: transaction._id
    }], { session });

    {/*  await (() => {
      return new Promise((resolve) => { setTimeout(resolve, 15 * 1000) });
    }) ()
    */}

    const creditLedgerEntry = new ledgerModel.create([{
        account: toAccount,
        type: 'CREDIT',
        amount,
        transaction: transaction._id
    }], { session });

    await transactionModel.findOneAndUpdate({ _id: transaction._id }, { status: 'COMPLETED' }, { session });

    await session.commitTransaction();
    session.endSession();

} catch (error) {
    return res.status(400).json({
            message: "Transaction is Pending due to some issue, please retry after sometime",
        })
}

    await emailService.sendTransactionEmail(req.user.email, req.user.name, amount, fromAccount, toAccount);

    return res.status(201).json({ message: 'Transaction completed successfully', transaction });

}

async function createSystemInitialFundsTransaction(req, res) {
    const { toAccount, amount, idempotencyKey } = req.body;

    if (!toAccount || !amount || !idempotencyKey) {
        return res.status(400).json({ message: 'To account, amount, and idempotency key are required' });
    }

    const toUserAccount = await accountModel.findOne({ _id: toAccount });

    if (!toUserAccount) {
        return res.status(404).json({ message: 'To account not found' });
    }

    const fromUserAccount = await accountModel.findOne({ systemAccount: true, user: req.user._id });

    if (!fromUserAccount) {
        return res.status(404).json({ message: 'System account not found' });
    }

    const session = await transactionModel.startSession();
    session.startTransaction();

    const transaction = new transactionModel.create({
        fromAccount: fromUserAccount._id,
        toAccount,
        amount,
        idempotencyKey,
        status: 'PENDING'
    });

    const debitLedgerEntry = new ledgerModel.create([{
        account: fromUserAccount._id,
        type: 'DEBIT',
        amount,
        transaction: transaction._id
    }], { session });

    const creditLedgerEntry = new ledgerModel.create([{
        account: toAccount,
        type: 'CREDIT',
        amount,
        transaction: transaction._id
    }], { session });

    transaction.status = 'COMPLETED';
    await transaction.save({ session });

    await session.commitTransaction();
    session.endSession();

    return res.status(201).json({ message: 'System initial funds transaction completed successfully', transaction });
}

module.exports = {
    createTransactionController,
    createSystemInitialFundsTransaction
};
