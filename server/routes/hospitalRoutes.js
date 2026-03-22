const express = require('express');
const router = express.Router();
const Hospital = require('../models/Hospital');

// GET /api/hospitals
router.get('/', async (req, res) => {
    try {
        const hospitals = await Hospital.find();
        res.json(hospitals);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/hospitals
router.post('/', async (req, res) => {
    try {
        const { name } = req.body;
        if (!name) return res.status(400).json({ error: "Name is required" });
        const hospital = new Hospital({ name });
        await hospital.save();
        res.status(201).json(hospital);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
