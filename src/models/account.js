const mongoose = require('mongoose');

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

const AccountModel = mongoose.model('Account', accountSchema);
module.exports = AccountModel;