const express = require('express');
const router = express.Router();
const Doctor = require('../models/Doctor');

// GET /api/doctors?hospitalId=...
router.get('/', async (req, res) => {
    try {
        const { hospitalId } = req.query;
        let query = {};
        if (hospitalId) {
            query.hospitalId = hospitalId;
        }
        const doctors = await Doctor.find(query).populate('hospitalId');
        res.json(doctors);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/doctors
router.post('/', async (req, res) => {
    try {
        const { name, walletAddress, hospitalId } = req.body;
        if (!name || !walletAddress || !hospitalId) {
            return res.status(400).json({ error: "Missing required fields: name, walletAddress, hospitalId" });
        }
        
        let doctor = await Doctor.findOne({ walletAddress: walletAddress.toLowerCase() });
        if (doctor) {
            doctor.name = name;
            doctor.hospitalId = hospitalId;
            await doctor.save();
        } else {
            doctor = new Doctor({ 
                name, 
                walletAddress: walletAddress.toLowerCase(), 
                hospitalId 
            });
            await doctor.save();
        }
        res.status(201).json(doctor);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
