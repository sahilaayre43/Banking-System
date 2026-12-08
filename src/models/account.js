const mongoose = require('mongoose');
const LedgerModel = require('./ledger');

const accountSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required: [true, 'User is required for account creation'],
        index: true
    },
    status: {
        type: String,
        enum:
        { 
            values: ['ACTIVE', 'INACTIVE', 'FROZEN'],
            message: 'Status must be either ACTIVE, INACTIVE, or FROZEN',
        },
        default: 'ACTIVE',
    },
   currency: {
        type: String,
        required: [true, 'Currency is required for account creation'],
        default: 'INR',
   }
}, {
    timestamps: true
});

accountSchema.index({ user: 1, status: 1 }, { unique: true });

accountSchema.methods.getBalance = async function() {

    const balanceData = await LedgerModel.aggregate([
        { $match: { account: this._id } },

        { $group: 
            { _id: null,
                totalDebit: {
                    $sum: { $cond: [{ $eq: ['$type', 'DEBIT'] }, '$amount', 0] } 
                },
                totalCredit: {
                    $sum: { $cond: [{ $eq: ['$type', 'CREDIT'] }, '$amount', 0] } 
                } 
            }   
        },
        { $project: { balance: { $subtract: ['$totalCredit', '$totalDebit'] } } }  
    ]);

    if (balanceData.length === 0) {
        return 0;
    }
    return balanceData[0].balance; 
};

const AccountModel = mongoose.model('Account', accountSchema);
module.exports = AccountModel;