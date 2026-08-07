import axios from 'axios';

const API = axios.create({
    baseURL: 'http://localhost:3001/api',
    timeout: 10000,
});

export const analytics = {
    getRevenue: () => API.get('/analytics/revenue').then(r => r.data),
    getMenu: () => API.get('/analytics/menu').then(r => r.data),
    getTrends: () => API.get('/analytics/trends').then(r => r.data),
    getUnderperformers: () => API.get('/analytics/underperformers').then(r => r.data),
    getSentiment: () => API.get('/analytics/sentiment').then(r => r.data),
};

export const combos = {
    getAll: () => API.get('/combos').then(r => r.data),
    getTop: () => API.get('/combos/top').then(r => r.data),
};

export const pricing = {
    getAll: () => API.get('/pricing').then(r => r.data),
    getIncreases: () => API.get('/pricing/increases').then(r => r.data),
    getDecreases: () => API.get('/pricing/decreases').then(r => r.data),
};

export const voice = {
    parse: (transcript, language) => API.post('/voice/parse', { transcript, language }).then(r => r.data),
    upsell: (cart_items) => API.post('/voice/upsell', { cart_items }).then(r => r.data),
    confirm: (payload) => API.post('/voice/confirm', payload).then(r => r.data),
    getMenu: () => API.get('/voice/menu').then(r => r.data),
};

export const orders = {
    getAll: () => API.get('/orders').then(r => r.data),
    create: (payload) => API.post('/orders', payload).then(r => r.data),
    getKOT: (id) => API.get(`/orders/${id}/kot`).then(r => r.data),
    setStatus: (id, status) => API.patch(`/orders/${id}/status`, { status }).then(r => r.data),
};

export default API;
