const express = require('express');
const router = express.Router();
const db = require('../config/db');

// 1. POST route for logging a metric
// Full Path: POST http://localhost:5000/api/health/log
router.post('/log', async (req, res) => {
    const { user_id, metric_type, metric_value } = req.body;

    if (!user_id || !metric_type || !metric_value) {
        return res.status(400).json({ error: "Missing required fields" });
    }

    try {
        // Using mysql2/promise syntax (await db.query)
        const sqlQuery = "INSERT INTO health_metrics (user_id, metric_type, metric_value) VALUES (?, ?, ?)";
        await db.query(sqlQuery, [user_id, metric_type, metric_value]);
        
        return res.status(201).json({ message: "Metric recorded successfully!" });
    } catch (error) {
        console.error("Database write error:", error);
        return res.status(500).json({ error: "Internal database server error" });
    }
});

// 2. GET route for fetching a user's logs
// Full Path: GET http://localhost:5000/api/health/logs/:user_id
router.get('/logs/:user_id', async (req, res) => {
    const { user_id } = req.params;

    try {
        const [results] = await db.query(
            "SELECT id, metric_type, metric_value, logged_at FROM health_metrics WHERE user_id = ? ORDER BY logged_at DESC", 
            [user_id]
        );
        return res.status(200).json(results);
    } catch (error) {
        console.error("Database read error:", error);
        return res.status(500).json({ error: "Failed to fetch logs" });
    }
});

module.exports = router;

// DELETE action to remove a specific metric record by its unique database ID
router.delete('/delete/:id', (req, res) => {
  const { id } = req.params;
  const sql = "DELETE FROM health_metrics WHERE id = ?";

  db.query(sql, [id], (err, result) => {
    if (err) {
      console.error("Error deleting metric from database:", err);
      return res.status(500).json({ error: err.message });
    }
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Record not found." });
    }

    res.status(200).json({ message: "Record successfully deleted." });
  });
});