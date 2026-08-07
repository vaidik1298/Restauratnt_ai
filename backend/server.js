const express = require('express');
const cors    = require('cors');
const path    = require('path');

const analyticsRoutes = require('./routes/analytics');
const combosRoutes    = require('./routes/combos');
const pricingRoutes   = require('./routes/pricing');
const voiceRoutes     = require('./routes/voice');
const ordersRoutes    = require('./routes/orders');

const app  = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (_, res) => res.json({ status: 'ok', ts: new Date() }));

// Routes
app.use('/api/analytics', analyticsRoutes);
app.use('/api/combos',    combosRoutes);
app.use('/api/pricing',   pricingRoutes);
app.use('/api/voice',     voiceRoutes);
app.use('/api/orders',    ordersRoutes);

// 404 handler
app.use((_, res) => res.status(404).json({ error: 'Route not found' }));

app.listen(PORT, () => {
  console.log(`\n🚀 Restaurant AI Backend running on http://localhost:${PORT}`);
  console.log(`   Health: http://localhost:${PORT}/api/health\n`);
});

module.exports = app;
