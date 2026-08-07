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

// GET /api/analytics/menu
router.get('/menu', (req, res) => {
    const data = loadJSON('menu_analytics.json');
    if (!data) return res.status(503).json({ error: 'ML data not ready. Run pipeline.py first.' });
    res.json(data);
});

// GET /api/analytics/revenue
router.get('/revenue', (req, res) => {
    const data = loadJSON('menu_analytics.json');
    if (!data) return res.status(503).json({ error: 'ML data not ready.' });
    res.json(data.kpis);
});

// GET /api/analytics/trends
router.get('/trends', (req, res) => {
    const data = loadJSON('menu_analytics.json');
    if (!data) return res.status(503).json({ error: 'ML data not ready.' });
    res.json(data.daily_trend);
});

// GET /api/analytics/underperformers
router.get('/underperformers', (req, res) => {
    const data = loadJSON('menu_analytics.json');
    if (!data) return res.status(503).json({ error: 'ML data not ready.' });
    const items = data.items.filter(i => i.classification === 'Puzzle' || i.classification === 'Dog');
    res.json(items);
});

// GET /api/analytics/stars
router.get('/stars', (req, res) => {
    const data = loadJSON('menu_analytics.json');
    if (!data) return res.status(503).json({ error: 'ML data not ready.' });
    const items = data.items.filter(i => i.classification === 'Star');
    res.json(items);
});

// GET /api/analytics/sentiment
router.get('/sentiment', (req, res) => {
    const data = loadJSON('sentiment_scores.json');
    if (!data) return res.status(503).json({ error: 'ML data not ready.' });
    res.json(data);
});

module.exports = router;
