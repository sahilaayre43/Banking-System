const userModel = require('../models/user');
const jwt = require('jsonwebtoken');
const tokenBlacklistModel = require("../models/blackList")

async function authMiddleware(req, res, next) { 
    const token = req.cookies.token || req.headers.authorization?.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            message: "Authentication token is missing",
            status: "failed"
        });
    }

    const isBlacklisted = await tokenBlacklistModel.findOne({ token })

    if (isBlacklisted) {
        return res.status(401).json({
            message: "Unautherized access, token is invalid"
        })
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await userModel.findById(decoded.userId)

        if (!user) {
            return res.status(404).json({ message: 'User not found.' });
        }

        req.user = user;
        next();

    }
     catch (error) {
        return res.status(401).json({ message: 'Invalid token.' });
    }
}

async function systemAuthMiddleware(req, res, next) {
    const token = req.cookies.token || req.headers.authorization?.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            message: "Authentication token is missing",
            status: "failed"
        });
    }

    const isBlacklisted = await tokenBlacklistModel.findOne({ token })

    if (isBlacklisted) {
        return res.status(401).json({
            message: "Unautherized access, token is invalid"
        })
    }


    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await userModel.findById(decoded.userId).select('+systemUser');

        if (!user || !user.systemUser) {
            return res.status(403).json({ message: 'Access denied. System user required.' });
        }

        req.user = user;
        next();

    } catch (error) {
        return res.status(401).json({ message: 'Invalid token.' });
    }
}

module.exports = {
    authMiddleware,
    systemAuthMiddleware
};