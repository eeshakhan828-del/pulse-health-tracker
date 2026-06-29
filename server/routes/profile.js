const express = require('express');
const router = express.Router();
// const db = require('../config/db'); // <-- Make sure to import your actual MySQL db connection path here

// 📦 GET PROFILE & TARGET CONFIGURATIONS
// This handles: http://localhost:5000/api/profile/:userId
router.get('/:userId', (req, res) => {
  const { userId } = req.params;
  const selectQuery = 'SELECT * FROM user_profiles WHERE user_id = ?';
  
  db.query(selectQuery, [userId], (err, results) => {
    if (err) {
      console.error("Database error fetching profile:", err);
      return res.status(500).json({ error: err.message });
    }
    
    if (results.length > 0) {
      return res.status(200).json(results[0]);
    } else {
      const insertDefault = 'INSERT INTO user_profiles (user_id, notebook_notes) VALUES (?, ?)';
      const defaultNotes = '// Use this professional space to log database architectures, assembly language registers, or university coursework targets.\n\n';
      
      db.query(insertDefault, [userId, defaultNotes], (insertErr) => {
        if (insertErr) {
          console.error("Error seeding default profile row:", insertErr);
          return res.status(500).json({ error: insertErr.message });
        }
        
        db.query(selectQuery, [userId], (fetchErr, newResults) => {
          if (fetchErr) return res.status(500).json({ error: fetchErr.message });
          res.status(200).json(newResults[0]);
        });
      });
    }
  });
});

// 💾 SAVE / UPDATE PROFILE & TARGET CONFIGURATIONS
// This handles: http://localhost:5000/api/profile/save
router.post('/save', (req, res) => {
  const { user_id, full_name, student_id, water_target, sleep_target, steps_target, notebook_notes } = req.body;

  const updateQuery = `
    UPDATE user_profiles 
    SET full_name = ?, student_id = ?, water_target = ?, sleep_target = ?, steps_target = ?, notebook_notes = ?
    WHERE user_id = ?
  `;

  db.query(
    updateQuery, 
    [full_name, student_id, water_target, sleep_target, steps_target, notebook_notes, user_id], 
    (err, result) => {
      if (err) {
        console.error("Error writing settings to MySQL:", err);
        return res.status(500).json({ error: err.message });
      }
      res.status(200).json({ message: '✅ Profile and settings synced successfully to MySQL!' });
    }
  );
});

module.exports = router;