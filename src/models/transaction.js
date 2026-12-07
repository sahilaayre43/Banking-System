const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
    
    fromAccount: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'account',
        required: [true, 'transaction must have a from account'],
        index: true
    },
    toAccount: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'account',
        required: [true, 'transaction must have a to account'],
        index: true
    },
    status: {
        type: String,
        enum: {
            values: ['PENDING', 'COMPLETED', 'FAILED', 'REVERSED'],
            message: 'status can be either PENDING, COMPLETED, FAILED, or REVERSED'
        },
        default: 'PENDING'
    },
    amount: {
        type: Number,
        required: [true, 'transaction must have an amount'],
        min: [0, 'amount must be greater than 0']
    },
    idempotencyKey: {
        type: String,
        required: [true, 'transaction must have an idempotency key'],
        unique: true,
        index: true
    },
}, {
    timestamps: true,
});

const TransactionModel = mongoose.model('Transaction', transactionSchema);
module.exports = TransactionModel;