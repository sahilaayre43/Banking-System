const userModel = require('../models/user');
const jwt = require('jsonwebtoken');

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

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '5d' });

    res.cookie("token", token, { httpOnly: true });

    res.status(201).json({
        message: "User registered successfully",
        status: "success",
        token: token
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

    await emailService.sendRegistrationEmail(user.email, user.name)
}

module.exports = { registerUser, loginUser };