const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const Fuse = require('fuse.js');

const DATA_DIR = path.join(__dirname, '..', 'data');

// ── Menu items (static) ─────────────────────────────────────────────────────
const MENU_ITEMS = [
    { id: 1, name: "Margherita Pizza", category: "Pizza", price: 280, cost: 120 },
    { id: 2, name: "Paneer Pizza", category: "Pizza", price: 320, cost: 150 },
    { id: 3, name: "Chicken Pizza", category: "Pizza", price: 380, cost: 180 },
    { id: 4, name: "BBQ Pizza", category: "Pizza", price: 360, cost: 170 },
    { id: 5, name: "Veg Burger", category: "Burger", price: 149, cost: 60 },
    { id: 6, name: "Chicken Burger", category: "Burger", price: 199, cost: 90 },
    { id: 7, name: "Double Patty Burger", category: "Burger", price: 249, cost: 120 },
    { id: 8, name: "Classic Fries", category: "Sides", price: 79, cost: 25 },
    { id: 9, name: "Peri Peri Fries", category: "Sides", price: 99, cost: 30 },
    { id: 10, name: "Onion Rings", category: "Sides", price: 69, cost: 20 },
    { id: 11, name: "Coke", category: "Beverage", price: 60, cost: 15 },
    { id: 12, name: "Pepsi", category: "Beverage", price: 60, cost: 15 },
    { id: 13, name: "Mango Lassi", category: "Beverage", price: 89, cost: 30 },
    { id: 14, name: "Cold Coffee", category: "Beverage", price: 110, cost: 40 },
    { id: 15, name: "Fresh Lime Soda", category: "Beverage", price: 69, cost: 20 },
    { id: 16, name: "Chocolate Lava Cake", category: "Dessert", price: 149, cost: 55 },
    { id: 17, name: "Gulab Jamun", category: "Dessert", price: 79, cost: 25 },
    { id: 18, name: "Ice Cream Sundae", category: "Dessert", price: 119, cost: 45 },
    { id: 19, name: "Paneer Tikka", category: "Starter", price: 229, cost: 90 },
    { id: 20, name: "Chicken Wings", category: "Starter", price: 269, cost: 110 },
    { id: 21, name: "Veg Spring Rolls", category: "Starter", price: 129, cost: 50 },
    { id: 22, name: "Garlic Bread", category: "Sides", price: 89, cost: 30 },
    { id: 23, name: "Cheese Garlic Bread", category: "Sides", price: 109, cost: 40 },
    { id: 24, name: "Pasta Arrabiata", category: "Pasta", price: 239, cost: 100 },
    { id: 25, name: "White Sauce Pasta", category: "Pasta", price: 259, cost: 110 },
    { id: 26, name: "Dal Tadka", category: "Indian", price: 159, cost: 50 },
    { id: 27, name: "Paneer Butter Masala", category: "Indian", price: 259, cost: 100 },
    { id: 28, name: "Butter Naan", category: "Indian", price: 49, cost: 20 },
    { id: 29, name: "Jeera Rice", category: "Indian", price: 129, cost: 40 },
    { id: 30, name: "Veg Thali", category: "Indian", price: 299, cost: 120 },
];

// ── Hinglish / Hindi keyword mappings ───────────────────────────────────────
const HINGLISH_MAP = {
    'paneer pizza': 'Paneer Pizza',
    'panir pizza': 'Paneer Pizza',
    'veg burger': 'Veg Burger',
    'chicken burger': 'Chicken Burger',
    'cold coffee': 'Cold Coffee',
    'mango lassi': 'Mango Lassi',
    'gulab jamun': 'Gulab Jamun',
    'dal tadka': 'Dal Tadka',
    'butter naan': 'Butter Naan',
    'jeera rice': 'Jeera Rice',
    'paneer tikka': 'Paneer Tikka',
    'chekhna': 'Paneer Tikka',
    'nashta': 'Veg Spring Rolls',
    'meetha': 'Gulab Jamun',
    'chai': 'Mango Lassi',
    'thanda': 'Coke',
    'pizza': 'Margherita Pizza',
    'burger': 'Veg Burger',
    'fries': 'Classic Fries',
    'coke': 'Coke',
    'pepsi': 'Pepsi',
    'lassi': 'Mango Lassi',
};

// ── Number words ─────────────────────────────────────────────────────────────
const NUM_WORDS = {
    zero: 0, one: 1, ek: 1, two: 2, do: 2, dui: 2, three: 3, teen: 3, tin: 3,
    four: 4, char: 4, five: 5, panch: 5, six: 6, che: 6, seven: 7, saat: 7,
    eight: 8, aath: 8, nine: 9, nau: 9, ten: 10,
};

// ── Fuzzy matcher ─────────────────────────────────────────────────────────────
const fuse = new Fuse(MENU_ITEMS, {
    keys: ['name'],
    threshold: 0.45,
    includeScore: true,
});

function parseTranscript(transcript) {
    const text = transcript.toLowerCase().trim();
    const items = [];

    // Try Hinglish mappings first
    for (const [kw, itemName] of Object.entries(HINGLISH_MAP)) {
        const re = new RegExp(`(\\d+|${Object.keys(NUM_WORDS).join('|')})?\\s*${kw}s?`, 'gi');
        let m;
        while ((m = re.exec(text)) !== null) {
            const qtyRaw = m[1] || '1';
const qtyLower = qtyRaw.toLowerCase();
const qty = (NUM_WORDS[qtyLower] !== undefined) ? NUM_WORDS[qtyLower] : (parseInt(qtyRaw) || 1);            const menuItem = MENU_ITEMS.find(i => i.name === itemName);
            if (menuItem) {
                items.push({ item_id: menuItem.id, item: menuItem.name, qty, price: menuItem.price });
            }
        }
    }

    // Fuzzy match remaining tokens
    if (items.length === 0) {
        // tokenize simple patterns: "<qty> <item>"
        const pattern = /(\d+|one|two|three|four|five|six|seven|eight|nine|ten|ek|do|teen|char|panch)\s+([a-z\s]{3,30})/gi;
        let m;
        while ((m = pattern.exec(text)) !== null) {
            const qtyRaw = m[1];
            const qtyLower2 = qtyRaw.toLowerCase();
            const qty = (NUM_WORDS[qtyLower2] !== undefined) ? NUM_WORDS[qtyLower2] : (parseInt(qtyRaw) || 1);            const query = m[2].trim();
            const results = fuse.search(query);
            if (results.length > 0 && results[0].score < 0.55) {
                const menuItem = results[0].item;
                if (!items.some(i => i.item_id === menuItem.id)) {
                    items.push({ item_id: menuItem.id, item: menuItem.name, qty, price: menuItem.price });
                }
            }
        }
    }

    return items;
}

function getUpsells(cartItems) {
    let combos = [];
    try {
        const comboPath = path.join(DATA_DIR, 'combo_rules.json');
        if (fs.existsSync(comboPath)) {
            combos = JSON.parse(fs.readFileSync(comboPath, 'utf8'));
        }
    } catch (_) { }

    const cartNames = cartItems.map(i => i.item.toLowerCase());
    const suggestions = [];

    for (const rule of combos.slice(0, 15)) {
        const ants = rule.antecedents.map(a => a.toLowerCase());
        if (ants.some(a => cartNames.includes(a))) {
            const missing = rule.consequents.filter(c => !cartNames.includes(c.toLowerCase()));
            if (missing.length > 0) {
                suggestions.push({
                    message: `Would you like to add ${missing.join(' and ')} to make it a combo? Save ₹${Math.round(rule.original_price - rule.combo_price)}!`,
                    items: missing,
                    combo_price: rule.combo_price,
                    original_price: rule.original_price,
                    savings: Math.round(rule.original_price - rule.combo_price),
                });
                if (suggestions.length >= 2) break;
            }
        }
    }

    // Fallback upsell
    if (suggestions.length === 0) {
        const hasDrink = cartItems.some(i => i.item.toLowerCase().includes('coke') || i.item.toLowerCase().includes('pepsi') || i.item.toLowerCase().includes('lassi'));
        if (!hasDrink) {
            suggestions.push({
                message: "Would you like to add a Coke or Mango Lassi to complete your meal?",
                items: ["Coke", "Mango Lassi"],
                combo_price: 60,
                original_price: 60,
                savings: 0,
            });
        }
    }

    return suggestions;
}

// ── Routes ───────────────────────────────────────────────────────────────────

// POST /api/voice/parse
router.post('/parse', (req, res) => {
    const { transcript, language } = req.body;
    if (!transcript) return res.status(400).json({ error: 'transcript is required' });

    const items = parseTranscript(transcript);
    const totalAmount = items.reduce((sum, i) => sum + i.price * i.qty, 0);

    res.json({
        transcript,
        language: language || 'en',
        recognized_items: items,
        total_amount: totalAmount,
        status: items.length > 0 ? 'success' : 'no_items_found',
        message: items.length > 0
            ? `Recognised ${items.length} item(s) in your order.`
            : 'Could not recognise any menu items. Please try again.',
    });
});

// POST /api/voice/upsell
router.post('/upsell', (req, res) => {
    const { cart_items } = req.body;
    if (!cart_items || !Array.isArray(cart_items)) {
        return res.status(400).json({ error: 'cart_items array required' });
    }
    const suggestions = getUpsells(cart_items);
    res.json({ upsell_suggestions: suggestions });
});

// POST /api/voice/confirm — generate KOT
router.post('/confirm', (req, res) => {
    const { cart_items, table_number, customer_name } = req.body;
    if (!cart_items || !Array.isArray(cart_items)) {
        return res.status(400).json({ error: 'cart_items array required' });
    }

    const orderId = uuidv4().split('-')[0].toUpperCase();
    const kot = {
        kot_id: `KOT-${orderId}`,
        order_id: orderId,
        timestamp: new Date().toISOString(),
        table_number: table_number || 'Takeaway',
        customer_name: customer_name || 'Guest',
        items: cart_items.map(i => ({
            item: i.item,
            qty: i.qty,
            price: i.price,
            subtotal: i.price * i.qty,
            special_instructions: i.instructions || '',
        })),
        subtotal: cart_items.reduce((s, i) => s + i.price * i.qty, 0),
        tax: Math.round(cart_items.reduce((s, i) => s + i.price * i.qty, 0) * 0.05),
        total: Math.round(cart_items.reduce((s, i) => s + i.price * i.qty, 0) * 1.05),
        status: 'CONFIRMED',
        source: 'VOICE_ORDER',
    };

    res.json({ success: true, kot });
});

// GET /api/voice/menu — return full menu for frontend picker
router.get('/menu', (_, res) => res.json(MENU_ITEMS));

module.exports = router;
