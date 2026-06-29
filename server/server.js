const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Main App Routes
// Main App Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/health', require('./routes/health'));
app.use('/api/profile', require('./routes/profile')); 

// Simple Test Route
app.get('/', (req, res) => {
    res.send('Pulse Health Tracker API is running smoothly!');
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server is tracking on port ${PORT}`);
});