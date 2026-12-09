const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Name is required for user registration'],
    },
    email: {
        type: String,
        required: [true, 'Email is required for user registration'],
        trim: true,
        lowercase: true,
        match: [/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/ , 'Please fill a valid email address'],
        unique: true,
    },
    password: {
        type: String,
        required: [true, 'Password is required for user registration'],
        minlength: [6, 'Password must be at least 6 characters long'],
        select: false, 
    },
    systemUser: {
        type: Boolean,
        default: false,
        immutable: true,
        select: false
    },
}, { 
    timestamps: true 
}
);

userSchema.pre('save', async function() {
    if (!this.isModified('password')) {
        return;
    }
    const hash = await bcrypt.hash(this.password, 12);
    this.password = hash;
    return;
})

userSchema.methods.comparePassword = async function(password) {
    return await bcrypt.compare(password, this.password);
}

const UserModel = mongoose.model('User', userSchema);
module.exports = UserModel;