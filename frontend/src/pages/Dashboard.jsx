import React, { useEffect, useState } from 'react';
import {
    LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
    Tooltip, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Legend
} from 'recharts';
import { TrendingUp, ShoppingBag, DollarSign, Award, AlertTriangle, Star } from 'lucide-react';
import { analytics } from '../api';

const COLORS = ['#C0392B', '#E67E22', '#F39C12', '#9B59B6', '#3498DB', '#1ABC9C', '#E74C3C', '#2ECC71'];

function KPICard({ icon, label, value, sub, color }) {
    return (
        <div className="glass kpi-glow p-5 flex items-start gap-4 transition-all duration-300 cursor-default">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
                style={{ background: `${color}20`, border: `1px solid ${color}40` }}>
                <span style={{ color }}>{icon}</span>
            </div>
            <div className="min-w-0">
                <p className="text-xs text-white/40 uppercase tracking-widest mb-1">{label}</p>
                <p className="text-2xl font-bold text-white truncate">{value}</p>
                {sub && <p className="text-xs text-white/50 mt-0.5">{sub}</p>}
            </div>
        </div>
    );
}

const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="custom-tooltip">
                <p className="text-white/70 text-xs mb-1">{label}</p>
                {payload.map((p, i) => (
                    <p key={i} style={{ color: p.color }} className="font-semibold text-sm">
                        {p.name}: ₹{Number(p.value).toLocaleString()}
                    </p>
                ))}
            </div>
        );
    }
    return null;
};

export default function Dashboard() {
    const [kpis, setKpis] = useState(null);
    const [trends, setTrends] = useState([]);
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([analytics.getRevenue(), analytics.getMenu(), analytics.getTrends()])
            .then(([rev, menu, trend]) => {
                setKpis(rev);
                setItems(menu.items || []);
                // Sample every 15 days for chart clarity
                const sampled = (trend || []).filter((_, i) => i % 15 === 0).slice(-20);
                setTrends(sampled);
            })
            .catch(() => { })
            .finally(() => setLoading(false));
    }, []);

    const topItems = [...items].sort((a, b) => b.total_revenue - a.total_revenue).slice(0, 6);
    const catData = items.reduce((acc, item) => {
        const cat = item.category || 'Other';
        acc[cat] = (acc[cat] || 0) + item.total_revenue;
        return acc;
    }, {});
    const pieData = Object.entries(catData).map(([name, value]) => ({ name, value: Math.round(value) }));

    return (
        <div className="p-8 space-y-8">
            {/* Hero */}
            <div className="glass-warm p-6 rounded-2xl">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-3xl font-bold gradient-text mb-1">Revenue Intelligence</h2>
                        <p className="text-white/50 text-sm">AI-powered insights for your restaurant — real-time profitability at a glance</p>
                    </div>
                    <div className="hidden md:flex items-center gap-2 text-xs px-4 py-2 rounded-xl"
                        style={{ background: 'rgba(39,174,96,0.15)', color: '#27AE60', border: '1px solid rgba(39,174,96,0.3)' }}>
                        <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                        2024 · 364 days of data
                    </div>
                </div>
            </div>

            {/* KPI Grid */}
            {loading ? (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[...Array(4)].map((_, i) => <div key={i} className="skeleton h-24 rounded-2xl" />)}
                </div>
            ) : kpis ? (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <KPICard icon={<DollarSign size={22} />} label="Total Revenue" value={`₹${(kpis.total_revenue / 100000).toFixed(1)}L`} sub="Full year 2024" color="#E67E22" />
                    <KPICard icon={<TrendingUp size={22} />} label="Total Profit" value={`₹${(kpis.total_profit / 100000).toFixed(1)}L`} sub={`${kpis.overall_margin_pct}% margin`} color="#27AE60" />
                    <KPICard icon={<ShoppingBag size={22} />} label="Avg Order Value" value={`₹${Math.round(kpis.avg_order_value)}`} sub="Per transaction" color="#3498DB" />
                    <KPICard icon={<Award size={22} />} label="Total Orders" value={kpis.total_orders?.toLocaleString()} sub="Unique orders" color="#9B59B6" />
                </div>
            ) : (
                <div className="glass p-6 rounded-2xl text-center text-orange-400">
                    <AlertTriangle className="mx-auto mb-2" size={32} />
                    <p className="font-semibold">Backend not reachable</p>
                    <p className="text-xs text-white/50 mt-1">Start the backend server and run the Python pipeline.</p>
                </div>
            )}

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Revenue Trend */}
                <div className="glass rounded-2xl p-6 lg:col-span-2">
                    <h3 className="text-sm font-semibold text-white/70 uppercase tracking-widest mb-4">Revenue Trend (Sampled)</h3>
                    {trends.length > 0 ? (
                        <ResponsiveContainer width="100%" height={220}>
                            <LineChart data={trends}>
                                <defs>
                                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#E67E22" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#E67E22" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                <XAxis dataKey="date" tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }} tickLine={false} />
                                <YAxis tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }} tickLine={false} axisLine={false} />
                                <Tooltip content={<CustomTooltip />} />
                                <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#E67E22" strokeWidth={2.5} dot={false} activeDot={{ r: 5, fill: '#E67E22' }} />
                                <Line type="monotone" dataKey="profit" name="Profit" stroke="#27AE60" strokeWidth={2} dot={false} strokeDasharray="4 2" />
                            </LineChart>
                        </ResponsiveContainer>
                    ) : <div className="skeleton h-48 rounded-xl" />}
                </div>

                {/* Category Pie */}
                <div className="glass rounded-2xl p-6">
                    <h3 className="text-sm font-semibold text-white/70 uppercase tracking-widest mb-4">Revenue by Category</h3>
                    {pieData.length > 0 ? (
                        <ResponsiveContainer width="100%" height={220}>
                            <PieChart>
                                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={85}
                                    dataKey="value" nameKey="name" paddingAngle={2}>
                                    {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                </Pie>
                                <Tooltip formatter={(v) => `₹${v.toLocaleString()}`}
                                    contentStyle={{ background: '#1e1212dd', border: '1px solid rgba(230,126,34,0.3)', borderRadius: '10px', fontFamily: 'Outfit' }} />
                            </PieChart>
                        </ResponsiveContainer>
                    ) : <div className="skeleton h-48 rounded-xl" />}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                        {pieData.map((d, i) => (
                            <span key={i} className="text-xs px-2 py-0.5 rounded-full" style={{ background: `${COLORS[i % COLORS.length]}22`, color: COLORS[i % COLORS.length] }}>
                                {d.name}
                            </span>
                        ))}
                    </div>
                </div>
            </div>

            {/* Top Items Bar Chart */}
            <div className="glass rounded-2xl p-6">
                <h3 className="text-sm font-semibold text-white/70 uppercase tracking-widest mb-4">Top 6 Items by Revenue</h3>
                {topItems.length > 0 ? (
                    <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={topItems} layout="vertical" margin={{ left: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
                            <XAxis type="number" tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }} tickLine={false} />
                            <YAxis type="category" dataKey="item_name" tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 11 }} width={130} tickLine={false} axisLine={false} />
                            <Tooltip content={<CustomTooltip />} />
                            <Bar dataKey="total_revenue" name="Revenue" radius={[0, 6, 6, 0]}>
                                {topItems.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                ) : <div className="skeleton h-40 rounded-xl" />}
            </div>
        </div>
    );
}
