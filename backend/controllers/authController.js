
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const SecurityEvent = require("../models/SecurityEvent");

// ==========================================
// LOG FAILED LOGIN + DETECT SUSPICIOUS ACTIVITY
// ==========================================

const logFailedLogin = async (req, email, message) => {
    try {
        const normalizedEmail = email.toLowerCase().trim();

        // 1. Save failed login event
        await SecurityEvent.create({
            eventType: "FAILED_LOGIN",
            email: normalizedEmail,
            ipAddress: req.ip,
            endpoint: req.originalUrl,
            message,
            severity: "MEDIUM",
            userAgent: req.get("user-agent")
        });

        // 2. Calculate time: Last 5 minutes
        const fiveMinutesAgo = new Date(
            Date.now() - 5 * 60 * 1000
        );

        // 3. Count failed login attempts
        const failedCount = await SecurityEvent.countDocuments({
            email: normalizedEmail,
            eventType: "FAILED_LOGIN",
            createdAt: { $gte: fiveMinutesAgo }
        });

        console.log(
            `Failed login attempts for ${normalizedEmail}: ${failedCount}`
        );

        // 4. Generate HIGH alert after 5 attempts
        if (failedCount >= 5) {

            // Check whether alert already exists
            const existingAlert = await SecurityEvent.findOne({
                email: normalizedEmail,
                eventType: "SUSPICIOUS_LOGIN_ACTIVITY",
                createdAt: { $gte: fiveMinutesAgo }
            });

            // 5. Prevent duplicate alerts
            if (!existingAlert) {

                await SecurityEvent.create({
                    eventType: "SUSPICIOUS_LOGIN_ACTIVITY",
                    email: normalizedEmail,
                    ipAddress: req.ip,
                    endpoint: req.originalUrl,
                    message:
                        "Multiple failed login attempts detected within 5 minutes",
                    severity: "HIGH",
                    userAgent: req.get("user-agent")
                });

                console.log(
                    "HIGH ALERT: Suspicious login activity detected!"
                );
            }
        }

    } catch (error) {
        console.error(
            "Security event logging error:",
            error.message
        );
    }
};


// ==========================================
// REGISTER USER
// ==========================================

const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // 1. Validate input
        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Please provide name, email and password"
            });
        }

        const normalizedEmail = email.toLowerCase().trim();

        // 2. Check existing user
        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        // 3. Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // 4. Create user
        const newUser = await User.create({
            name,
            email: normalizedEmail,
            password: hashedPassword,
            role: "developer"
        });

        return res.status(201).json({
            message: "User registered successfully",
            user: {
                id: newUser._id,
                name: newUser.name,
                email: newUser.email,
                role: newUser.role
            }
        });

    } catch (error) {
        console.error("Registration error:", error.message);

        return res.status(500).json({
            message: "Registration failed"
        });
    }
};


// ==========================================
// LOGIN USER
// ==========================================

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        // 1. Validate input
        if (!email || !password) {
            return res.status(400).json({
                message: "Please provide email and password"
            });
        }

        const normalizedEmail = email.toLowerCase().trim();

        // 2. Find user
        const user = await User.findOne({
            email: normalizedEmail
        }).select("+password");

        // 3. User not found
        if (!user) {

            await logFailedLogin(
                req,
                normalizedEmail,
                "Login attempt with unregistered email"
            );

            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // 4. Compare password
        const isPasswordCorrect = await bcrypt.compare(
            password,
            user.password
        );

        // 5. Incorrect password
        if (!isPasswordCorrect) {

            await logFailedLogin(
                req,
                normalizedEmail,
                "Incorrect password"
            );

            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // 6. Generate JWT token
        const token = jwt.sign(
            {
                userId: user._id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1h"
            }
        );

        // 7. Return successful login response
        return res.status(200).json({
            message: "Login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            message: "Login failed"
        });
    }
};


// ==========================================
// GET USER PROFILE
// ==========================================

const getProfile = async (req, res) => {
    try {

        // 1. Get user ID from authMiddleware
        const user = await User.findById(req.user.userId);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        // 2. Return user profile
        return res.status(200).json({
            message: "Profile fetched successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Profile error:", error.message);

        return res.status(500).json({
            message: "Unable to fetch profile"
        });
    }
};


// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
    registerUser,
    loginUser,
    getProfile
};
