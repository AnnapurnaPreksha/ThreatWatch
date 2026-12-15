
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const helmet = require("helmet");
const authRoutes = require("./routes/authRoutes");
const client = require("@prometheus-io/client");

const {
    collectDefaultMetrics,
    Counter,
    Histogram,
    register
} = client;

// Collect default Node.js metrics
collectDefaultMetrics();

// Count HTTP requests
const httpRequestsTotal = new Counter({
    name: "http_requests_total",
    help: "Total number of HTTP requests",
    labelNames: ["method", "status_code"]
});

// Measure HTTP response time
const httpRequestDuration = new Histogram({
    name: "http_request_duration_seconds",
    help: "HTTP request response time in seconds",
    labelNames: ["method", "status_code"],
    buckets: [0.1, 0.3, 0.5, 1, 2, 5]
});

require("dotenv").config();

const app = express();

// Prometheus HTTP monitoring middleware
app.use((req, res, next) => {
    const end = httpRequestDuration.startTimer();

    res.on("finish", () => {
        const labels = {
            method: req.method,
            status_code: res.statusCode
        };

        httpRequestsTotal.inc(labels);
        end(labels);
    });

    next();
});

app.disable("x-powered-by");

// Security headers
app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                baseUri: ["'self'"],
                frameAncestors: ["'none'"],
                objectSrc: ["'none'"],
                scriptSrc: ["'self'"],
                styleSrc: ["'self'", "'unsafe-inline'"],
                imgSrc: ["'self'", "data:", "https:"],
                connectSrc: ["'self'"],
                formAction: ["'self'"],
                upgradeInsecureRequests: null
            }
        },
        crossOriginEmbedderPolicy: true
    })
);

// CORS
const allowedOrigins = process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(",").map(origin => origin.trim())
    : [];

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(new Error("Not allowed by CORS"));
    }
}));

// Prevent caching of all backend responses, including 404s
app.use((req, res, next) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    next();
});

app.use((req, res, next) => {
    res.setHeader(
        "Permissions-Policy",
        "camera=(), microphone=(), geolocation=()"
    );
    next();
});

app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);

// Prometheus metrics endpoint
app.get("/metrics", async (req, res) => {
    try {
        res.set("Content-Type", register.contentType);
        res.end(await register.metrics());
    } catch (error) {
        res.status(500).end(error.message);
    }
});

app.get("/", (req, res) => {
    res.send("ThreatWatch Backend is Running!");
});

// MongoDB connection
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB Connected Successfully!");

        const PORT = process.env.PORT || 3000;

        app.listen(PORT, () => {
            console.log(`ThreatWatch server running on port ${PORT}`);
        });
    })
    .catch((error) => {
        console.error("MongoDB Connection Failed:", error.message);
    });
