const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/patients', require('./src/routes/patients'));
app.use('/api/consultation', require('./src/routes/consultation'));
app.use('/api/pharmacy', require('./src/routes/pharmacy'));
app.use('/api/lab', require('./src/routes/lab'));
app.use('/api/doctors', require('./src/routes/doctors'));

// Health check
app.get('/', (req, res) => {
  res.json({ 
    status: 'MedBridge Backend Running ✅',
    version: '1.0.0'
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ MedBridge Server running on http://localhost:${PORT}`);
});