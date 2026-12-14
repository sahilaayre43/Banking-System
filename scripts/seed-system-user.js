require('dotenv').config();

const mongoose = require('mongoose');
const userModel = require('../src/models/user');
const accountModel = require('../src/models/account');

async function seedSystemUser() {
    const email = process.env.SYSTEM_USER_EMAIL?.trim().toLowerCase();
    const password = process.env.SYSTEM_USER_PASSWORD;
    const name = process.env.SYSTEM_USER_NAME || 'System User';

    if (!email || !password) {
        throw new Error('SYSTEM_USER_EMAIL and SYSTEM_USER_PASSWORD must be set');
    }

    await mongoose.connect(process.env.MONGODB_URI);

    let user = await userModel.findOne({ email }).select('+systemUser');

    if (user) {
        if (!user.systemUser) {
            await userModel.collection.updateOne(
                { _id: user._id },
                { $set: { systemUser: true } }
            );
        }
    } else {
        user = await userModel.create({
            name,
            email,
            password,
            systemUser: true
        });
    }

    let account = await accountModel.findOne({ user: user._id, status: 'ACTIVE' });
    if (!account) {
        account = await accountModel.create({ user: user._id });
    }

    console.log(`System user is ready: ${email}`);
    console.log(`System account ID: ${account._id}`);
}

seedSystemUser()
    .catch((error) => {
        console.error('Failed to seed system user:', error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await mongoose.disconnect();
    });
