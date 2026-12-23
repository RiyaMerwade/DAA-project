const express = require("express");
const db = require("../config/db");

const router = express.Router();

function fail(res, error) {
    console.error("LifeLink API error:", error.message);
    return res.status(500).json({
        success: false,
        message: "Database operation failed."
    });
}

// Dashboard statistics
router.get("/stats", async (req, res) => {
    try {
        const queries = await Promise.all([
            db.query("SELECT COUNT(*) AS total FROM donors"),
            db.query("SELECT COUNT(*) AS total FROM blood_inventory"),
            db.query("SELECT COALESCE(SUM(units_available), 0) AS total FROM blood_inventory WHERE expiry_date >= CURDATE()"),
            db.query("SELECT COUNT(*) AS total FROM emergency_requests WHERE request_status IN ('Pending','Processing')")
        ]);

        res.json({
            success: true,
            donors: queries[0][0][0].total,
            inventoryRecords: queries[1][0][0].total,
            availableUnits: queries[2][0][0].total,
            activeRequests: queries[3][0][0].total
        });
    } catch (error) {
        fail(res, error);
    }
});

// Blood banks
router.get("/banks", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT * FROM blood_banks ORDER BY bank_name"
        );
        res.json({ success: true, data: rows });
    } catch (error) {
        fail(res, error);
    }
});

router.post("/banks", async (req, res) => {
    try {
        const { bank_name, address, city, latitude, longitude, contact_number } = req.body;

        if (!bank_name || !address || !city || !contact_number) {
            return res.status(400).json({
                success: false,
                message: "Bank name, address, city and contact number are required."
            });
        }

        const [result] = await db.query(
            `INSERT INTO blood_banks
            (bank_name, address, city, latitude, longitude, contact_number)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [bank_name, address, city, latitude || null, longitude || null, contact_number]
        );

        res.status(201).json({
            success: true,
            message: "Blood bank added successfully.",
            bank_id: result.insertId
        });
    } catch (error) {
        fail(res, error);
    }
});

// Hospitals
router.get("/hospitals", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT * FROM hospitals ORDER BY hospital_name"
        );
        res.json({ success: true, data: rows });
    } catch (error) {
        fail(res, error);
    }
});

router.post("/hospitals", async (req, res) => {
    try {
        const { hospital_name, address, city, contact_number } = req.body;

        if (!hospital_name || !address || !city || !contact_number) {
            return res.status(400).json({
                success: false,
                message: "Hospital name, address, city and contact number are required."
            });
        }

        const [result] = await db.query(
            `INSERT INTO hospitals
            (hospital_name, address, city, contact_number)
            VALUES (?, ?, ?, ?)`,
            [hospital_name, address, city, contact_number]
        );

        res.status(201).json({
            success: true,
            message: "Hospital added successfully.",
            hospital_id: result.insertId
        });
    } catch (error) {
        fail(res, error);
    }
});

// Donors
router.get("/donors", async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT d.*, b.bank_name
            FROM donors d
            LEFT JOIN blood_banks b ON d.bank_id = b.bank_id
            ORDER BY d.donor_id DESC
        `);
        res.json({ success: true, data: rows });
    } catch (error) {
        fail(res, error);
    }
});

router.post("/donors", async (req, res) => {
    try {
        const {
            donor_name, blood_group, age, contact_number,
            city, bank_id, availability_status, last_donation_date
        } = req.body;

        const groups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

        if (!donor_name || !groups.includes(blood_group) ||
            !Number.isInteger(Number(age)) || Number(age) < 18 ||
            !contact_number || !city || !Number.isInteger(Number(bank_id))) {
            return res.status(400).json({
                success: false,
                message: "Enter valid donor details. Donors must be at least 18 years old and linked to a blood bank."
            });
        }

        const status = availability_status || "Available";

        if (!["Available", "Unavailable"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid availability status."
            });
        }

        const [result] = await db.query(
            `INSERT INTO donors
            (donor_name, blood_group, age, contact_number, city, bank_id, availability_status, last_donation_date)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                donor_name, blood_group, Number(age), contact_number,
                city, Number(bank_id), status, last_donation_date || null
            ]
        );

        res.status(201).json({
            success: true,
            message: "Donor registered successfully.",
            donor_id: result.insertId
        });
    } catch (error) {
        fail(res, error);
    }
});

// Blood inventory
router.get("/inventory", async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT i.*, b.bank_name, b.city
            FROM blood_inventory i
            JOIN blood_banks b ON i.bank_id = b.bank_id
            ORDER BY i.expiry_date ASC
        `);
        res.json({ success: true, data: rows });
    } catch (error) {
        fail(res, error);
    }
});

router.post("/inventory", async (req, res) => {
    try {
        const { bank_id, blood_group, units_available, collection_date, expiry_date } = req.body;
        const groups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

        if (!Number.isInteger(Number(bank_id)) ||
            !groups.includes(blood_group) ||
            !Number.isInteger(Number(units_available)) ||
            Number(units_available) < 0 ||
            !collection_date || !expiry_date ||
            new Date(expiry_date) <= new Date(collection_date)) {
            return res.status(400).json({
                success: false,
                message: "Provide a valid bank, blood group, non-negative units, collection date and later expiry date."
            });
        }

        const [result] = await db.query(
            `INSERT INTO blood_inventory
            (bank_id, blood_group, units_available, collection_date, expiry_date)
            VALUES (?, ?, ?, ?, ?)`,
            [Number(bank_id), blood_group, Number(units_available), collection_date, expiry_date]
        );

        res.status(201).json({
            success: true,
            message: "Blood inventory record added successfully.",
            inventory_id: result.insertId
        });
    } catch (error) {
        fail(res, error);
    }
});

// Emergency requests
router.get("/requests", async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT r.*, h.hospital_name, h.city
            FROM emergency_requests r
            JOIN hospitals h ON r.hospital_id = h.hospital_id
            ORDER BY r.created_at DESC
        `);
        res.json({ success: true, data: rows });
    } catch (error) {
        fail(res, error);
    }
});

router.post("/requests", async (req, res) => {
    try {
        const {
            hospital_id, blood_group, units_required,
            urgency_level, patient_reference
        } = req.body;

        const groups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

        if (!Number.isInteger(Number(hospital_id)) ||
            !groups.includes(blood_group) ||
            !Number.isInteger(Number(units_required)) ||
            Number(units_required) < 1 ||
            !Number.isInteger(Number(urgency_level)) ||
            Number(urgency_level) < 1 || Number(urgency_level) > 5) {
            return res.status(400).json({
                success: false,
                message: "Provide a valid hospital, blood group, units and urgency level from 1 to 5."
            });
        }

        const [result] = await db.query(
            `INSERT INTO emergency_requests
            (hospital_id, blood_group, units_required, urgency_level, patient_reference)
            VALUES (?, ?, ?, ?, ?)`,
            [
                Number(hospital_id), blood_group, Number(units_required),
                Number(urgency_level), patient_reference || null
            ]
        );

        res.status(201).json({
            success: true,
            message: "Emergency request registered successfully.",
            request_id: result.insertId
        });
    } catch (error) {
        fail(res, error);
    }
});

module.exports = router;
