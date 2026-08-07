const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');

const DATA_DIR = path.join(__dirname, '..', 'data');

function loadJSON(name) {
    const fp = path.join(DATA_DIR, name);
    if (!fs.existsSync(fp)) return null;
    return JSON.parse(fs.readFileSync(fp, 'utf8'));
}

// GET /api/pricing
router.get('/', (req, res) => {
    const data = loadJSON('price_suggestions.json');
    if (!data) return res.status(503).json({ error: 'Pricing data not ready. Run pipeline.py first.' });
    res.json(data);
});

// GET /api/pricing/increases — only price-increase suggestions
router.get('/increases', (req, res) => {
    const data = loadJSON('price_suggestions.json');
    if (!data) return res.status(503).json({ error: 'Pricing data not ready.' });
    res.json(data.filter(i => i.action === 'increase'));
});

// GET /api/pricing/decreases
router.get('/decreases', (req, res) => {
    const data = loadJSON('price_suggestions.json');
    if (!data) return res.status(503).json({ error: 'Pricing data not ready.' });
    res.json(data.filter(i => i.action === 'decrease'));
});

module.exports = router;
