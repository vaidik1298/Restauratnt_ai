/**
 * Voice Copilot ML Module
 * NLP intent parser for multilingual restaurant ordering
 * Handles English, Hindi, and Hinglish transcripts
 */

const Fuse = require('fuse.js');
const path = require('path');
const fs = require('fs');

// ── Full menu list (mirrors voice.js route) ─────────────────────────────────
const MENU_ITEMS = [
    { id: 1,  name: "Margherita Pizza",     category: "Pizza",    price: 280, cost: 120 },
    { id: 2,  name: "Paneer Pizza",         category: "Pizza",    price: 320, cost: 150 },
    { id: 3,  name: "Chicken Pizza",        category: "Pizza",    price: 380, cost: 180 },
    { id: 4,  name: "BBQ Pizza",            category: "Pizza",    price: 360, cost: 170 },
    { id: 5,  name: "Veg Burger",           category: "Burger",   price: 149, cost: 60  },
    { id: 6,  name: "Chicken Burger",       category: "Burger",   price: 199, cost: 90  },
    { id: 7,  name: "Double Patty Burger",  category: "Burger",   price: 249, cost: 120 },
    { id: 8,  name: "Classic Fries",        category: "Sides",    price: 79,  cost: 25  },
    { id: 9,  name: "Peri Peri Fries",      category: "Sides",    price: 99,  cost: 30  },
    { id: 10, name: "Onion Rings",          category: "Sides",    price: 69,  cost: 20  },
    { id: 11, name: "Coke",                 category: "Beverage", price: 60,  cost: 15  },
    { id: 12, name: "Pepsi",                category: "Beverage", price: 60,  cost: 15  },
    { id: 13, name: "Mango Lassi",          category: "Beverage", price: 89,  cost: 30  },
    { id: 14, name: "Cold Coffee",          category: "Beverage", price: 110, cost: 40  },
    { id: 15, name: "Fresh Lime Soda",      category: "Beverage", price: 69,  cost: 20  },
    { id: 16, name: "Chocolate Lava Cake",  category: "Dessert",  price: 149, cost: 55  },
    { id: 17, name: "Gulab Jamun",          category: "Dessert",  price: 79,  cost: 25  },
    { id: 18, name: "Ice Cream Sundae",     category: "Dessert",  price: 119, cost: 45  },
    { id: 19, name: "Paneer Tikka",         category: "Starter",  price: 229, cost: 90  },
    { id: 20, name: "Chicken Wings",        category: "Starter",  price: 269, cost: 110 },
    { id: 21, name: "Veg Spring Rolls",     category: "Starter",  price: 129, cost: 50  },
    { id: 22, name: "Garlic Bread",         category: "Sides",    price: 89,  cost: 30  },
    { id: 23, name: "Cheese Garlic Bread",  category: "Sides",    price: 109, cost: 40  },
    { id: 24, name: "Pasta Arrabiata",      category: "Pasta",    price: 239, cost: 100 },
    { id: 25, name: "White Sauce Pasta",    category: "Pasta",    price: 259, cost: 110 },
    { id: 26, name: "Dal Tadka",            category: "Indian",   price: 159, cost: 50  },
    { id: 27, name: "Paneer Butter Masala", category: "Indian",   price: 259, cost: 100 },
    { id: 28, name: "Butter Naan",          category: "Indian",   price: 49,  cost: 20  },
    { id: 29, name: "Jeera Rice",           category: "Indian",   price: 129, cost: 40  },
    { id: 30, name: "Veg Thali",            category: "Indian",   price: 299, cost: 120 },
];

// ── Hinglish/Hindi keyword mappings ─────────────────────────────────────────
const HINGLISH_MAP = {
    'paneer pizza':         'Paneer Pizza',
    'panir pizza':          'Paneer Pizza',
    'chicken pizza':        'Chicken Pizza',
    'bbq pizza':            'BBQ Pizza',
    'margherita':           'Margherita Pizza',
    'veg burger':           'Veg Burger',
    'chicken burger':       'Chicken Burger',
    'double patty':         'Double Patty Burger',
    'double burger':        'Double Patty Burger',
    'classic fries':        'Classic Fries',
    'peri peri fries':      'Peri Peri Fries',
    'onion rings':          'Onion Rings',
    'cold coffee':          'Cold Coffee',
    'mango lassi':          'Mango Lassi',
    'fresh lime soda':      'Fresh Lime Soda',
    'lime soda':            'Fresh Lime Soda',
    'gulab jamun':          'Gulab Jamun',
    'lava cake':            'Chocolate Lava Cake',
    'chocolate cake':       'Chocolate Lava Cake',
    'ice cream':            'Ice Cream Sundae',
    'sundae':               'Ice Cream Sundae',
    'paneer tikka':         'Paneer Tikka',
    'chicken wings':        'Chicken Wings',
    'spring rolls':         'Veg Spring Rolls',
    'garlic bread':         'Garlic Bread',
    'cheese garlic bread':  'Cheese Garlic Bread',
    'pasta arrabiata':      'Pasta Arrabiata',
    'arrabiata':            'Pasta Arrabiata',
    'white sauce pasta':    'White Sauce Pasta',
    'dal tadka':            'Dal Tadka',
    'dal':                  'Dal Tadka',
    'paneer butter masala': 'Paneer Butter Masala',
    'paneer makhani':       'Paneer Butter Masala',
    'butter naan':          'Butter Naan',
    'naan':                 'Butter Naan',
    'jeera rice':           'Jeera Rice',
    'veg thali':            'Veg Thali',
    'thali':                'Veg Thali',
    // Hinglish shortcuts
    'pizza':    'Margherita Pizza',
    'burger':   'Veg Burger',
    'fries':    'Classic Fries',
    'coke':     'Coke',
    'cola':     'Coke',
    'pepsi':    'Pepsi',
    'lassi':    'Mango Lassi',
    'coffee':   'Cold Coffee',
    'chai':     'Mango Lassi',
    'thanda':   'Coke',
    'meetha':   'Gulab Jamun',
    'nashta':   'Veg Spring Rolls',
    'tikka':    'Paneer Tikka',
    'wings':    'Chicken Wings',
};

// ── Number word dictionary (EN + HI) ─────────────────────────────────────────
const NUM_WORDS = {
    zero: 0, one: 1, ek: 1, two: 2, do: 2, dui: 2,
    three: 3, teen: 3, tin: 3, four: 4, char: 4,
    five: 5, panch: 5, six: 6, che: 6,
    seven: 7, saat: 7, eight: 8, aath: 8,
    nine: 9, nau: 9, ten: 10, das: 10,
};

// ── Fuzzy matcher ─────────────────────────────────────────────────────────────
const fuse = new Fuse(MENU_ITEMS, {
    keys: ['name'],
    threshold: 0.42,
    includeScore: true,
    minMatchCharLength: 3,
});

/**
 * Parse a transcript into structured order items.
 * Tries Hinglish keyword map first, then regex quantity extraction,
 * then fuzzy matching for remainder.
 */
function parseTranscript(transcript) {
    const text = transcript.toLowerCase().trim();
    const found = new Map(); // item_id → {item, qty, price}

    // Sort keywords longest-first to avoid partial matches
    const keywords = Object.keys(HINGLISH_MAP).sort((a, b) => b.length - a.length);
    const numPattern = `(\\d+|${Object.keys(NUM_WORDS).join('|')})?`;

    for (const kw of keywords) {
        const re = new RegExp(`${numPattern}\\s*${kw.replace(/[-()]/g, '\\$&')}s?`, 'gi');
        let m;
        while ((m = re.exec(text)) !== null) {
            const itemName = HINGLISH_MAP[kw];
            const menuItem = MENU_ITEMS.find(i => i.name === itemName);
            if (!menuItem) continue;
            if (found.has(menuItem.id)) continue; // avoid duplicates from multi-keyword match

            const qtyRaw = (m[1] || '1').toLowerCase();
            const qty = NUM_WORDS[qtyRaw] !== undefined ? NUM_WORDS[qtyRaw] : (parseInt(qtyRaw) || 1);
            found.set(menuItem.id, { item_id: menuItem.id, item: menuItem.name, qty, price: menuItem.price });
        }
    }

    // Secondary pass: "<qty> <item-phrase>" pattern via fuzzy search
    if (found.size === 0) {
        const pattern = /(\d+|one|two|three|four|five|six|seven|eight|nine|ten|ek|do|teen|char|panch)\s+([a-z\s]{3,35})/gi;
        let m;
        while ((m = pattern.exec(text)) !== null) {
            const qtyRaw = m[1].toLowerCase();
            const qty = NUM_WORDS[qtyRaw] !== undefined ? NUM_WORDS[qtyRaw] : (parseInt(qtyRaw) || 1);
            const query = m[2].trim();
            const results = fuse.search(query);
            if (results.length > 0 && results[0].score < 0.5) {
                const menuItem = results[0].item;
                if (!found.has(menuItem.id)) {
                    found.set(menuItem.id, { item_id: menuItem.id, item: menuItem.name, qty, price: menuItem.price });
                }
            }
        }
    }

    return Array.from(found.values());
}

/**
 * Detect intent from transcript.
 * Returns: 'order' | 'cancel' | 'confirm' | 'modify' | 'unknown'
 */
function detectIntent(transcript) {
    const t = transcript.toLowerCase();
    if (/\b(cancel|remove|delete|cancel order)\b/.test(t)) return 'cancel';
    if (/\b(confirm|yes|okay|ok|place|send|finalize)\b/.test(t)) return 'confirm';
    if (/\b(change|modify|update|replace|instead)\b/.test(t)) return 'modify';
    if (/\b(want|order|give|add|need|like|get|do|ek|two|teen)\b/.test(t)) return 'order';
    return 'unknown';
}

/**
 * Get upsell suggestions based on cart items and combo rules.
 */
function getUpsellSuggestions(cartItems, comboRulesPath) {
    let combos = [];
    try {
        if (fs.existsSync(comboRulesPath)) {
            combos = JSON.parse(fs.readFileSync(comboRulesPath, 'utf8'));
        }
    } catch (_) { }

    const cartNames = cartItems.map(i => i.item.toLowerCase());
    const suggestions = [];

    for (const rule of combos.slice(0, 20)) {
        const ants = rule.antecedents.map(a => a.toLowerCase());
        if (ants.some(a => cartNames.includes(a))) {
            const missing = rule.consequents.filter(c => !cartNames.includes(c.toLowerCase()));
            if (missing.length > 0 && suggestions.length < 3) {
                suggestions.push({
                    message: `Would you like to add ${missing.join(' and ')} to make it a combo? Save ₹${Math.round(rule.original_price - rule.combo_price)}!`,
                    items: missing,
                    combo_price: rule.combo_price,
                    original_price: rule.original_price,
                    savings: Math.round(rule.original_price - rule.combo_price),
                    profit_uplift_pct: rule.profit_uplift_pct,
                });
            }
        }
    }

    // Fallback: suggest a drink if none in cart
    if (suggestions.length === 0) {
        const hasDrink = cartItems.some(i =>
            ['coke', 'pepsi', 'lassi', 'coffee', 'soda'].some(d => i.item.toLowerCase().includes(d))
        );
        if (!hasDrink) {
            suggestions.push({
                message: 'Would you like to add Coke or Mango Lassi to complete your meal?',
                items: ['Coke', 'Mango Lassi'],
                combo_price: 60, original_price: 60, savings: 0,
            });
        }
        // Suggest a dessert if no dessert
        const hasDessert = cartItems.some(i => {
            const menu = MENU_ITEMS.find(m => m.name === i.item);
            return menu?.category === 'Dessert';
        });
        if (!hasDessert && suggestions.length < 2) {
            suggestions.push({
                message: 'Complete your meal with a Gulab Jamun or Chocolate Lava Cake!',
                items: ['Gulab Jamun', 'Chocolate Lava Cake'],
                combo_price: 79, original_price: 79, savings: 0,
            });
        }
    }

    return suggestions;
}

/**
 * Build a KOT (Kitchen Order Ticket) JSON from confirmed cart.
 */
function buildKOT(cartItems, meta = {}) {
    const subtotal = cartItems.reduce((s, i) => s + i.price * i.qty, 0);
    const tax = Math.round(subtotal * 0.05);
    const orderId = Math.random().toString(36).slice(2, 8).toUpperCase();
    return {
        kot_id:        `KOT-${orderId}`,
        order_id:      orderId,
        timestamp:     new Date().toISOString(),
        table_number:  meta.table_number  || 'Takeaway',
        customer_name: meta.customer_name || 'Guest',
        items: cartItems.map(i => ({
            item:                 i.item,
            qty:                  i.qty,
            price:                i.price,
            subtotal:             i.price * i.qty,
            special_instructions: i.instructions || '',
        })),
        subtotal,
        tax,
        total:  subtotal + tax,
        status: 'CONFIRMED',
        source: 'VOICE_ORDER',
        printed_at: new Date().toISOString(),
    };
}

module.exports = {
    parseTranscript,
    detectIntent,
    getUpsellSuggestions,
    buildKOT,
    MENU_ITEMS,
};