
const mongoose = require("mongoose");

const securityEventSchema = new mongoose.Schema(
    {
        eventType: {
            type: String,
            required: true
        },

        email: {
            type: String,
            default: null
        },

        ipAddress: {
            type: String,
            default: "unknown"
        },

        endpoint: {
            type: String,
            default: null
        },

        message: {
            type: String,
            required: true
        },

        severity: {
            type: String,
            enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
            default: "LOW"
        },

        userAgent: {
            type: String,
            default: null
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model(
    "SecurityEvent",
    securityEventSchema
);
