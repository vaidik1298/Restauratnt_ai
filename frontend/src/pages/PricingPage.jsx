import React, { useEffect, useState } from 'react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, Cell, ReferenceLine
} from 'recharts';
import { TrendingUp, TrendingDown, Minus, Package, DollarSign, Zap, Target } from 'lucide-react';
import { pricing as pricingApi } from '../api';

const ACTION_META = {
    increase: { color: '#27AE60', icon: <TrendingUp size={13} />, badgeCls: 'badge-increase', label: 'Increase' },
    decrease: { color: '#C0392B', icon: <TrendingDown size={13} />, badgeCls: 'badge-decrease', label: 'Decrease' },
    maintain: { color: '#E67E22', icon: <Minus size={13} />, badgeCls: 'badge-maintain', label: 'Maintain' },
    bundle:   { color: '#8E44AD', icon: <Package size={13} />, badgeCls: 'badge-bundle', label: 'Bundle' },
};

const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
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
};

export default function PricingPage() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('All');
    const [sortBy, setSortBy] = useState('impact');

    useEffect(() => {
        pricingApi.getAll()
            .then(data => setItems(data || []))
            .catch(() => { })
            .finally(() => setLoading(false));
    }, []);

    const filtered = filter === 'All' ? items : items.filter(i => i.action === filter.toLowerCase());
    const sorted = [...filtered].sort((a, b) => {
        if (sortBy === 'impact') return Math.abs(b.est_profit_impact) - Math.abs(a.est_profit_impact);
        if (sortBy === 'delta') return Math.abs(b.price_delta_pct) - Math.abs(a.price_delta_pct);
        return a.item_name.localeCompare(b.item_name);
    });

    // Summary stats
    const increases = items.filter(i => i.action === 'increase');
    const decreases = items.filter(i => i.action === 'decrease');
    const totalImpact = items.reduce((s, i) => s + (i.est_profit_impact || 0), 0);
    const avgMarginCurrent = items.length
        ? (items.reduce((s, i) => s + i.current_margin_pct, 0) / items.length).toFixed(1)
        : 0;
    const avgMarginNew = items.length
        ? (items.reduce((s, i) => s + i.new_margin_pct, 0) / items.length).toFixed(1)
        : 0;

    // Chart data — top 10 by impact
    const chartData = [...items]
        .sort((a, b) => Math.abs(b.est_profit_impact) - Math.abs(a.est_profit_impact))
        .slice(0, 10)
        .map(i => ({
            name: i.item_name.split(' ').slice(0, 2).join(' '),
            current: i.current_price,
            suggested: i.suggested_price,
            delta: i.price_delta,
            action: i.action,
        }));

    return (
        <div className="p-8 space-y-8">
            {/* Header */}
            <div className="glass-warm rounded-2xl p-6">
                <h2 className="text-2xl font-bold gradient-text mb-1">Price Optimization</h2>
                <p className="text-white/50 text-sm">AI-driven pricing suggestions based on demand elasticity and margin targets</p>
                <div className="flex flex-wrap items-center gap-3 mt-4">
                    {['All', 'Increase', 'Decrease', 'Maintain', 'Bundle'].map(f => (
                        <button key={f} onClick={() => setFilter(f)}
                            className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${filter === f ? 'text-white' : 'text-white/40 hover:text-white/70'}`}
                            style={filter === f ? { background: 'linear-gradient(135deg,#C0392B,#E67E22)' } : { background: 'rgba(255,255,255,0.06)' }}>
                            {f}
                        </button>
                    ))}
                    <div className="ml-auto flex items-center gap-2">
                        <span className="text-xs text-white/40">Sort by:</span>
                        <select value={sortBy} onChange={e => setSortBy(e.target.value)}
                            className="text-xs bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-white/70 outline-none cursor-pointer">
                            <option value="impact">Profit Impact</option>
                            <option value="delta">Price Delta %</option>
                            <option value="name">Name</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* KPI Summary */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                    { icon: <TrendingUp size={18} />, label: 'Price Increases', value: loading ? '—' : increases.length, color: '#27AE60' },
                    { icon: <TrendingDown size={18} />, label: 'Price Decreases', value: loading ? '—' : decreases.length, color: '#C0392B' },
                    { icon: <DollarSign size={18} />, label: 'Est. Profit Uplift', value: loading ? '—' : `₹${(totalImpact / 1000).toFixed(0)}K`, color: '#E67E22' },
                    { icon: <Zap size={18} />, label: 'Margin Improvement', value: loading ? '—' : `${avgMarginCurrent}% → ${avgMarginNew}%`, color: '#9B59B6' },
                ].map((s, i) => (
                    <div key={i} className="glass rounded-2xl p-4 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${s.color}20` }}>
                            <span style={{ color: s.color }}>{s.icon}</span>
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs text-white/40">{s.label}</p>
                            <p className="font-bold text-white truncate">{s.value}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Bar Chart — Current vs Suggested */}
            <div className="glass rounded-2xl p-6">
                <h3 className="text-sm font-semibold text-white/70 uppercase tracking-widest mb-5">
                    Current vs Suggested Prices (Top 10 by Impact)
                </h3>
                {loading ? <div className="skeleton h-56 rounded-xl" /> : (
                    <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={chartData} margin={{ left: 10, right: 10 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                            <XAxis dataKey="name" tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 10 }} tickLine={false} />
                            <YAxis tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }} tickLine={false} axisLine={false} />
                            <Tooltip content={<CustomTooltip />} />
                            <Bar dataKey="current" name="Current ₹" fill="rgba(255,255,255,0.15)" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="suggested" name="Suggested ₹" radius={[4, 4, 0, 0]}>
                                {chartData.map((d, i) => (
                                    <Cell key={i} fill={ACTION_META[d.action]?.color || '#E67E22'} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                )}
                <div className="flex flex-wrap gap-4 mt-3">
                    <div className="flex items-center gap-2 text-xs text-white/40">
                        <span className="w-3 h-3 rounded-sm bg-white/15 inline-block" /> Current Price
                    </div>
                    {Object.entries(ACTION_META).map(([key, m]) => (
                        <div key={key} className="flex items-center gap-2 text-xs text-white/40">
                            <span className="w-3 h-3 rounded-sm inline-block" style={{ background: m.color }} /> {m.label}
                        </div>
                    ))}
                </div>
            </div>

            {/* Pricing Table */}
            <div className="glass rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                    <h3 className="text-sm font-semibold text-white/70 uppercase tracking-widest">
                        Price Optimization Table
                    </h3>
                    <span className="text-xs text-white/40">{sorted.length} items</span>
                </div>
                {loading ? (
                    <div className="p-6 space-y-3">
                        {[...Array(8)].map((_, i) => <div key={i} className="skeleton h-12 rounded-xl" />)}
                    </div>
                ) : sorted.length === 0 ? (
                    <div className="p-12 text-center text-white/40">
                        No pricing data. Run the Python ML pipeline first.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full tbl">
                            <thead>
                                <tr>
                                    <th className="text-left">Item</th>
                                    <th className="text-left">Category</th>
                                    <th className="text-right">Current ₹</th>
                                    <th className="text-right">Suggested ₹</th>
                                    <th className="text-right">Change</th>
                                    <th className="text-right">Margin Now</th>
                                    <th className="text-right">Margin New</th>
                                    <th className="text-center">Action</th>
                                    <th className="text-left">Rationale</th>
                                </tr>
                            </thead>
                            <tbody>
                                {sorted.map((item) => {
                                    const meta = ACTION_META[item.action] || ACTION_META.maintain;
                                    const delta = item.price_delta;
                                    return (
                                        <tr key={item.item_id}>
                                            <td className="font-medium text-white/90 text-sm whitespace-nowrap">{item.item_name}</td>
                                            <td className="text-white/50 text-sm">{item.category}</td>
                                            <td className="text-right text-sm text-white/70">₹{item.current_price}</td>
                                            <td className="text-right text-sm font-semibold" style={{ color: meta.color }}>
                                                ₹{item.suggested_price}
                                            </td>
                                            <td className="text-right text-sm">
                                                <span className={`font-semibold ${delta > 0 ? 'text-green-400' : delta < 0 ? 'text-red-400' : 'text-yellow-400'}`}>
                                                    {delta > 0 ? '+' : ''}{delta} ({item.price_delta_pct > 0 ? '+' : ''}{item.price_delta_pct}%)
                                                </span>
                                            </td>
                                            <td className="text-right text-sm text-white/60">{item.current_margin_pct}%</td>
                                            <td className="text-right text-sm" style={{ color: item.new_margin_pct > item.current_margin_pct ? '#27AE60' : '#E67E22' }}>
                                                {item.new_margin_pct}%
                                            </td>
                                            <td className="text-center">
                                                <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${meta.badgeCls}`}>
                                                    {meta.icon} {meta.label}
                                                </span>
                                            </td>
                                            <td className="text-xs text-white/40 max-w-xs">{item.rationale}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}