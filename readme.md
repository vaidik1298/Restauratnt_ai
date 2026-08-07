# 🍽️ Restaurant AI — Revenue Intelligence & Voice Copilot

A full-stack hackathon-ready system that gives restaurant operators **AI-driven insights on revenue, menu profitability, price optimization, combo recommendations**, and an intelligent **voice ordering copilot** — all in one modern dashboard.

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Python 3.9+
- pip packages: `pandas numpy textblob mlxtend`

---

### Step 1 — Generate Datasets

```bash
cd datasets
python generate_data.py
```

Produces:
- `transaction_data.csv` — 6000+ order rows
- `menu_pricing.csv` — 30 menu items
- `reviews.csv` — 1000+ customer reviews

---

### Step 2 — Run ML Pipeline

```bash
cd backend/ml/python
pip install pandas numpy textblob mlxtend
python pipeline.py
```

Outputs to `backend/data/`:
- `menu_analytics.json`
- `combo_rules.json`
- `price_suggestions.json`
- `sentiment_scores.json`

---

### Step 3 — Start Backend

```bash
cd backend
npm install
npm start
# Server running at http://localhost:3001
```

#### Test API endpoints
```bash
curl http://localhost:3001/api/health
curl http://localhost:3001/api/analytics/revenue
curl http://localhost:3001/api/combos
curl http://localhost:3001/api/pricing

# Voice parse
curl -X POST http://localhost:3001/api/voice/parse \
  -H "Content-Type: application/json" \
  -d '{"transcript":"I want two paneer pizzas and one coke"}'
```

---

### Step 4 — Start Frontend

```bash
cd frontend
npm install
npm run dev
# Open http://localhost:5173
```

---

## 🏗️ Project Structure

```
restaurant-ai/
├── datasets/
│   ├── generate_data.py          # Synthetic data generator
│   ├── transaction_data.csv      # Generated
│   ├── menu_pricing.csv          # Generated
│   └── reviews.csv               # Generated
│
├── backend/
│   ├── server.js                 # Express entry point (port 3001)
│   ├── package.json
│   ├── routes/
│   │   ├── analytics.js          # GET /api/analytics/*
│   │   ├── combos.js             # GET /api/combos
│   │   ├── pricing.js            # GET /api/pricing
│   │   ├── voice.js              # POST /api/voice/parse|upsell|confirm
│   │   └── orders.js             # GET/POST /api/orders
│   ├── ml/
│   │   ├── voiceCopilot.js       # NLP intent parser (Node.js)
│   │   └── python/
│   │       ├── pipeline.py       # Master orchestrator
│   │       ├── revenue_engine.py # Margin, velocity, Boston Matrix
│   │       ├── combo_engine.py   # Apriori market basket analysis
│   │       ├── price_optimizer.py# Demand elasticity pricing
│   │       └── sentiment_engine.py # TextBlob NLP review analysis
│   └── data/                     # Pre-computed JSON (auto-generated)
│
├── frontend/
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── src/
│       ├── main.jsx              # React entry
│       ├── App.jsx               # Router + sidebar layout
│       ├── api.js                # Axios API client
│       ├── index.css             # Global styles + design tokens
│       └── pages/
│           ├── Dashboard.jsx     # KPIs + charts
│           ├── MenuAnalytics.jsx # Boston Matrix scatter plot
│           ├── CombosPage.jsx    # Combo recommendation cards
│           ├── PricingPage.jsx   # Price optimization table
│           ├── VoiceCopilot.jsx  # Voice ordering interface
│           └── OrderMonitor.jsx  # Live order feed + KOT viewer
│
└── database/
    └── schema.sql                # PostgreSQL schema (optional)
```

---

## 🤖 AI Modules

### Revenue Intelligence Engine
- Contribution margin per item
- Sales velocity (units/day)
- Boston Matrix classification (Star / Plow Horse / Puzzle / Dog)
- Popularity score = `freq × sentiment`
- Profitability score = `margin × volume`

### Combo Recommendation Engine
- Apriori algorithm (mlxtend) on transaction baskets
- Falls back to curated combos if mlxtend unavailable
- Metrics: support, confidence, lift
- 8% combo discount applied automatically

### Price Optimization Engine
- Demand elasticity signals from daily velocity
- Strategy per item: increase / decrease / maintain / bundle
- Minimum margin guardrails (1.3× cost floor)

### Sentiment Analysis Engine
- TextBlob polarity scoring (falls back to rating proxy)
- Per-item sentiment score (0–1 scale)
- Feeds into popularity score weighting

### Voice Copilot
- Hinglish/Hindi keyword map (50+ terms)
- Fuzzy matching via Fuse.js
- Word-to-number conversion (EN + HI)
- Web Speech API in browser
- Languages: English, Hindi, Hinglish

---

## 🎨 Design System

| Token       | Value     |
|-------------|-----------|
| Primary red | `#C0392B` |
| Orange      | `#E67E22` |
| Cream       | `#FDF6E3` |
| Dark brown  | `#3E2723` |
| Background  | `#0f0a0a` |
| Font        | Outfit (Google Fonts) |

---

## 📡 API Reference

| Method | Endpoint                      | Description                    |
|--------|-------------------------------|--------------------------------|
| GET    | `/api/health`                 | Health check                   |
| GET    | `/api/analytics/revenue`      | KPI summary                    |
| GET    | `/api/analytics/menu`         | Per-item analytics             |
| GET    | `/api/analytics/trends`       | Daily revenue trend            |
| GET    | `/api/analytics/underperformers` | Dog + Puzzle items          |
| GET    | `/api/analytics/sentiment`    | Per-item sentiment scores      |
| GET    | `/api/combos`                 | Top combo recommendations      |
| GET    | `/api/combos/top`             | Top 5 by lift                  |
| GET    | `/api/pricing`                | Price optimization suggestions |
| POST   | `/api/voice/parse`            | Parse transcript → order JSON  |
| POST   | `/api/voice/upsell`           | Get upsell suggestions         |
| POST   | `/api/voice/confirm`          | Confirm order → KOT            |
| GET    | `/api/voice/menu`             | Full menu list                 |
| GET    | `/api/orders`                 | All orders                     |
| POST   | `/api/orders`                 | Create order                   |
| GET    | `/api/orders/:id/kot`         | Get KOT for order              |
| PATCH  | `/api/orders/:id/status`      | Update order status            |

---

## 🏆 Hackathon Demo Flow

1. **Dashboard** — Show AI-computed revenue KPIs and trend charts
2. **Menu Analytics** — Walk through Boston Matrix quadrant analysis
3. **Combos** — Show Apriori-discovered combos with lift scores
4. **Pricing** — Demonstrate demand-based price suggestions
5. **Voice Copilot** — Live demo: speak "Ek paneer pizza aur do coke" → structured JSON → KOT
6. **Order Monitor** — Show live KOT and status progression