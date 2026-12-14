const userModel = require('../models/user');
const jwt = require('jsonwebtoken');
const tokenBlacklistModel = require('../models/blackList')
const emailService = require('../services/email.service');

async function registerUser(req, res) {
    const { name, email, password } = req.body;

    const isExists = await userModel.findOne({ email: email });

    if (isExists) {
        return res.status(400).json({
            message: "User already exists",
            status: "failed"
        });
    }

    const user = await userModel.create({ name, email, password });

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '5d' });

    res.cookie("token", token, { httpOnly: true });

    res.status(201).json({
        message: "User registered successfully",
        status: "success",
        token: token
    });

    emailService.sendRegistrationEmail(user.email, user.name)
        .catch((error) => {
            console.error(`Registration email failed for user ${user._id}:`, error);
        });
}

async function loginUser(req, res) {
    const { email, password } = req.body;

    const user = await userModel.findOne({ email: email }).select('+password');

    if (!user) {
        return res.status(400).json({
            message: "User not found",
            status: "failed"
        });
    }

    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
        return res.status(400).json({
            message: "Invalid password",
            status: "failed"
        });
    }

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '5d' });

    res.cookie("token", token, { httpOnly: true });

    res.status(200).json({
        message: "User logged in successfully",
        status: "success",
        token: token
    });

}

async function logoutUser(req, res) {
    const token = req.cookies.token || req.headers.authorization?.split(" ")[ 1 ]

    if (!token) {
        return res.status(200).json({
            message: "User logged out successfully"
        })
    }

    res.cookie("token", "")

    await tokenBlacklistModel.create({
        token: token
    })

    res.clearCookie("token")

    res.status(200).json({
        message: "User logged out successfully"
    })
}

module.exports = { registerUser, logoutUser, loginUser };