require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const hospitalRoutes = require('./routes/hospitalRoutes');
const doctorRoutes = require('./routes/doctorRoutes');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/medchain';

mongoose.connect(MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

app.use('/api/hospitals', hospitalRoutes);
app.use('/api/doctors', doctorRoutes);

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
