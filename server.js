const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const db = require("./server/config/db");
const algorithmRoutes = require("./server/routes/algorithms");
const recordRoutes = require("./server/routes/records");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        application: "Smart Blood Bank",
        status: "Online",
        message: "Smart Blood Bank server is running!"
    });
});

app.get("/api/db-health", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT DATABASE() AS database_name"
        );

        res.json({
            success: true,
            message: "Railway MySQL connected successfully!",
            database: rows[0].database_name
        });
    } catch (error) {
        console.error("Database health check failed:", error.message);

        res.status(500).json({
            success: false,
            message: "Database connection failed."
        });
    }
});

app.use("/api/algorithms", algorithmRoutes);
app.use("/api/records", recordRoutes);

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Requested resource not found."
    });
});

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Smart Blood Bank running on port ${PORT}`);
});



