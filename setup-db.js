const mysql = require("mysql2/promise");
require("dotenv").config();

async function setupDatabase() {
    let connection;

    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: Number(process.env.DB_PORT || 3306),
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            ssl: { rejectUnauthorized: false }
        });

        console.log("Connected to Railway MySQL!");

        const queries = [
            `CREATE TABLE IF NOT EXISTS blood_banks (
                bank_id INT AUTO_INCREMENT PRIMARY KEY,
                bank_name VARCHAR(150) NOT NULL,
                address VARCHAR(255) NOT NULL,
                city VARCHAR(100) NOT NULL,
                latitude DECIMAL(10,7),
                longitude DECIMAL(10,7),
                contact_number VARCHAR(20)
            )`,
            `CREATE TABLE IF NOT EXISTS hospitals (
                hospital_id INT AUTO_INCREMENT PRIMARY KEY,
                hospital_name VARCHAR(150) NOT NULL,
                address VARCHAR(255),
                city VARCHAR(100),
                contact_number VARCHAR(20)
            )`,
            `CREATE TABLE IF NOT EXISTS donors (
                donor_id INT AUTO_INCREMENT PRIMARY KEY,
                donor_name VARCHAR(150) NOT NULL,
                blood_group VARCHAR(5) NOT NULL,
                age INT,
                contact_number VARCHAR(20),
                city VARCHAR(100),
                bank_id INT,
                availability_status ENUM('Available','Unavailable')
                    DEFAULT 'Available',
                last_donation_date DATE,
                FOREIGN KEY (bank_id) REFERENCES blood_banks(bank_id)
            )`,
            `CREATE TABLE IF NOT EXISTS blood_inventory (
                inventory_id INT AUTO_INCREMENT PRIMARY KEY,
                bank_id INT NOT NULL,
                blood_group VARCHAR(5) NOT NULL,
                units_available INT NOT NULL DEFAULT 0,
                collection_date DATE,
                expiry_date DATE NOT NULL,
                FOREIGN KEY (bank_id) REFERENCES blood_banks(bank_id)
            )`,
            `CREATE TABLE IF NOT EXISTS emergency_requests (
                request_id INT AUTO_INCREMENT PRIMARY KEY,
                hospital_id INT NOT NULL,
                blood_group VARCHAR(5) NOT NULL,
                units_required INT NOT NULL,
                urgency_level INT NOT NULL DEFAULT 1,
                patient_reference VARCHAR(100),
                request_status ENUM(
                    'Pending','Processing','Fulfilled','Cancelled'
                ) DEFAULT 'Pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (hospital_id) REFERENCES hospitals(hospital_id)
            )`,
            `CREATE TABLE IF NOT EXISTS blood_distributions (
                distribution_id INT AUTO_INCREMENT PRIMARY KEY,
                request_id INT NOT NULL,
                bank_id INT NOT NULL,
                units_distributed INT NOT NULL,
                distribution_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (request_id) REFERENCES emergency_requests(request_id),
                FOREIGN KEY (bank_id) REFERENCES blood_banks(bank_id)
            )`
        ];

        for (const query of queries) {
            await connection.execute(query);
        }

        const [tables] = await connection.query("SHOW TABLES");

        console.log("\nDatabase tables created successfully!");
        console.table(tables);

    } catch (error) {
        console.error("\nDatabase setup failed:", error.message);
        process.exitCode = 1;
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

setupDatabase();

