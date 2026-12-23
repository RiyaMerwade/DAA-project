const express = require("express");
const { execFile } = require("child_process");
const path = require("path");

const router = express.Router();

const algorithmPath = path.join(
    __dirname,
    "../../algorithms/smart_blood_bank.exe"
);

router.post("/run", (req, res) => {
    const { algorithm } = req.body;
    let args = [];

    if (algorithm === "sort") {
        const { input } = req.body;

        if (!Array.isArray(input) || input.length === 0 ||
            !input.every(date => typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date))) {
            return res.status(400).json({
                success: false,
                message: "Provide expiry dates in YYYY-MM-DD format."
            });
        }

        args = ["sort", input.join(",")];
    }
    else if (algorithm === "hash") {
        const { input, target } = req.body;

        if (typeof input !== "string" || typeof target !== "string" ||
            !input.trim() || !target.trim()) {
            return res.status(400).json({
                success: false,
                message: "Provide donor blood groups and a target blood group."
            });
        }

        args = ["hash", target.trim(), input.trim()];
    }
    else if (algorithm === "priority") {
        const { requests } = req.body;

        if (!Array.isArray(requests) || requests.length === 0 ||
            !requests.every(item => typeof item === "string" && /^\d+:[1-5]$/.test(item))) {
            return res.status(400).json({
                success: false,
                message: "Provide requests in ID:urgency format. Urgency must be 1 to 5."
            });
        }

        args = ["priority", requests.join(",")];
    }
    else if (algorithm === "bfs") {
        const { vertices, edges, start } = req.body;

        if (!Number.isInteger(vertices) || vertices < 1 ||
            !Number.isInteger(start) || start < 0 || start >= vertices ||
            typeof edges !== "string") {
            return res.status(400).json({
                success: false,
                message: "Provide valid vertices, edges and starting vertex."
            });
        }

        args = ["bfs", String(vertices), edges, String(start)];
    }
    else {
        return res.status(400).json({
            success: false,
            message: "Choose sort, hash, priority or bfs."
        });
    }

    execFile(
        algorithmPath,
        args,
        { timeout: 10000 },
        (error, stdout, stderr) => {
            if (error) {
                console.error("C++ execution error:", stderr || error.message);

                return res.status(500).json({
                    success: false,
                    message: "C++ algorithm execution failed."
                });
            }

            res.json({
                success: true,
                algorithm,
                input: req.body,
                output: stdout.trim()
            });
        }
    );
});

module.exports = router;
