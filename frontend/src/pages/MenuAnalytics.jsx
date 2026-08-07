import React, { useEffect, useState } from 'react';
import {
    ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, Cell, ReferenceLine
} from 'recharts';
import { Star, Zap, TrendingDown, Dog, AlertCircle } from 'lucide-react';
import { analytics } from '../api';

const CLASS_META = {
    Star: { color: '#E67E22', icon: <Star size={13} />, label: 'Star', badgeCls: 'badge-star' },
    Puzzle: { color: '#9B59B6', icon: <AlertCircle size={13} />, label: 'Puzzle', badgeCls: 'badge-puzzle' },
    'Plow Horse': { color: '#3498DB', icon: <Zap size={13} />, label: 'Plow Horse', badgeCls: 'badge-plow' },
    Dog: { color: '#95A5A6', icon: <TrendingDown size={13} />, label: 'Dog', badgeCls: 'badge-dog' },
};

const ScatterTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const d = payload[0].payload;
    return (
        <div className="custom-tooltip">
            <p className="font-semibold text-white text-sm mb-1">{d.item_name}</p>
            <p className="text-xs text-white/60">Category: {d.category}</p>
            <p className="text-xs" style={{ color: '#E67E22' }}>Profitability: {(d.profitability_score * 100).toFixed(0)}%</p>
            <p className="text-xs" style={{ color: '#3498DB' }}>Popularity: {(d.popularity_score * 100).toFixed(0)}%</p>
            <p className="text-xs" style={{ color: '#27AE60' }}>Revenue: ₹{d.total_revenue?.toLocaleString()}</p>
        </div>
    );
};

export default function MenuAnalytics() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('All');

    useEffect(() => {
        analytics.getMenu()
            .then(data => setItems(data.items || []))
            .catch(() => { })
            .finally(() => setLoading(false));
    }, []);

    const filtered = filter === 'All' ? items : items.filter(i => i.classification === filter);
    const sorted = [...filtered].sort((a, b) => b.profitability_score - a.profitability_score);

    // Scatter data — scale for display
    const scatterData = items.map(i => ({
        ...i,
        x: Math.round(i.popularity_score * 100),
        y: Math.round(i.profitability_score * 100),
    }));

    return (
        <div className="p-8 space-y-8">
            {/* Header */}
            <div className="glass-warm rounded-2xl p-6">
                <h2 className="text-2xl font-bold gradient-text mb-1">Menu Analytics</h2>
                <p className="text-white/50 text-sm">Boston Matrix analysis — classify items by profitability and popularity</p>
                <div className="flex flex-wrap gap-2 mt-4">
                    {['All', 'Star', 'Plow Horse', 'Puzzle', 'Dog'].map(c => (
                        <button key={c} onClick={() => setFilter(c)}
                            className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${filter === c ? 'text-white' : 'text-white/40 hover:text-white/70'
                                }`}
                            style={filter === c ? { background: 'linear-gradient(135deg,#C0392B,#E67E22)' } : { background: 'rgba(255,255,255,0.06)' }}>
                            {c}
                        </button>
                    ))}
                </div>
            </div>

            {/* Quadrant Legend */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {Object.entries(CLASS_META).map(([key, meta]) => (
                    <div key={key} className="glass rounded-xl p-4 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${meta.color}20` }}>
                            <span style={{ color: meta.color }}>{meta.icon}</span>
                        </div>
                        <div>
                            <p className="text-xs font-semibold text-white/80">{meta.label}</p>
                            <p className="text-xs text-white/40">{items.filter(i => i.classification === key).length} items</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Scatter Plot */}
            <div className="glass rounded-2xl p-6">
                <h3 className="text-sm font-semibold text-white/70 uppercase tracking-widest mb-1">Profitability vs Popularity Matrix</h3>
                <p className="text-xs text-white/40 mb-5">Each bubble = one menu item · Q1=Star · Q2=Puzzle · Q3=Dog · Q4=Plow Horse</p>
                {loading ? <div className="skeleton h-72 rounded-xl" /> : (
                    <ResponsiveContainer width="100%" height={320}>
                        <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                            <XAxis type="number" dataKey="x" name="Popularity" domain={[0, 100]}
                                label={{ value: 'Popularity →', position: 'insideBottom', offset: -5, fill: 'rgba(255,255,255,0.3)', fontSize: 11 }}
                                tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }} tickLine={false} />
                            <YAxis type="number" dataKey="y" name="Profitability" domain={[0, 100]}
                                label={{ value: 'Profitability →', angle: -90, position: 'insideLeft', fill: 'rgba(255,255,255,0.3)', fontSize: 11 }}
                                tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }} tickLine={false} axisLine={false} />
                            <ReferenceLine x={50} stroke="rgba(255,255,255,0.1)" strokeDasharray="4 4" />
                            <ReferenceLine y={50} stroke="rgba(255,255,255,0.1)" strokeDasharray="4 4" />
                            <Tooltip content={<ScatterTooltip />} />
                            <Scatter data={scatterData} name="Items">
                                {scatterData.map((d, i) => (
                                    <Cell key={i} fill={CLASS_META[d.classification]?.color || '#888'} opacity={0.85} />
                                ))}
                            </Scatter>
                        </ScatterChart>
                    </ResponsiveContainer>
                )}
            </div>

            {/* Leaderboard Table */}
            <div className="glass rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                    <h3 className="text-sm font-semibold text-white/70 uppercase tracking-widest">Item Ranking Leaderboard</h3>
                </div>
                {loading ? (
                    <div className="p-6 space-y-3">{[...Array(6)].map((_, i) => <div key={i} className="skeleton h-10 rounded-xl" />)}</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full tbl">
                            <thead><tr>
                                <th className="text-left">#</th>
                                <th className="text-left">Item</th>
                                <th className="text-left">Category</th>
                                <th className="text-right">Revenue</th>
                                <th className="text-right">Margin %</th>
                                <th className="text-right">Velocity/day</th>
                                <th className="text-center">Status</th>
                            </tr></thead>
                            <tbody>
                                {sorted.map((item, i) => {
                                    const meta = CLASS_META[item.classification] || CLASS_META['Dog'];
                                    return (
                                        <tr key={item.item_id}>
                                            <td className="text-white/40 text-sm">{i + 1}</td>
                                            <td className="font-medium text-white/90 text-sm">{item.item_name}</td>
                                            <td className="text-white/50 text-sm">{item.category}</td>
                                            <td className="text-right text-sm text-white/80">₹{item.total_revenue?.toLocaleString()}</td>
                                            <td className="text-right text-sm" style={{ color: item.margin_pct > 50 ? '#27AE60' : '#E67E22' }}>
                                                {item.margin_pct?.toFixed(1)}%
                                            </td>
                                            <td className="text-right text-sm text-white/60">{item.sales_velocity?.toFixed(1)}</td>
                                            <td className="text-center">
                                                <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${meta.badgeCls}`}>
                                                    {meta.icon}{meta.label}
                                                </span>
                                            </td>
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
