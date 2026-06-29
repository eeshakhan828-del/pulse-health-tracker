const mysql = require('mysql2');
require('dotenv').config(); // Tries to load .env if available

// Create the connection pool with automatic local fallbacks
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',          // Falls back to 'root' if .env fails
    password: process.env.DB_PASSWORD || '',      // Falls back to empty password for XAMPP
    database: process.env.DB_NAME || 'pulse_db',  // Falls back to your database name
    port: process.env.DB_PORT || 3307,            // Falls back to our working port 3307
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

module.exports = pool.promise();