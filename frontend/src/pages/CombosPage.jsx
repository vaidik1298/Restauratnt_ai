import React, { useEffect, useState } from 'react';
import { Layers, TrendingUp, Package, Percent } from 'lucide-react';
import { combos as combosApi } from '../api';

function ComboCard({ rule, rank }) {
    const savings = rule.original_price - rule.combo_price;
    return (
        <div className="glass rounded-2xl p-5 hover:scale-[1.01] transition-transform duration-200 cursor-default">
            <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl flex items-center justify-center text-sm font-bold"
                        style={{ background: 'linear-gradient(135deg,#C0392B,#E67E22)', color: 'white' }}>
                        {rank}
                    </div>
                    <div className="text-xs text-white/40 uppercase tracking-wide">
                        Support: {(rule.support * 100).toFixed(1)}%
                    </div>
                </div>
                <div className="text-xs px-2 py-1 rounded-lg badge-increase font-semibold">
                    +{rule.profit_uplift_pct}% profit
                </div>
            </div>

            {/* Items display */}
            <div className="flex flex-wrap items-center gap-2 mb-4">
                {rule.antecedents.map((item, i) => (
                    <span key={i} className="text-sm font-medium px-3 py-1.5 rounded-xl text-white"
                        style={{ background: 'rgba(192,57,43,0.25)', border: '1px solid rgba(192,57,43,0.3)' }}>
                        {item}
                    </span>
                ))}
                <span className="text-orange-400 font-bold">+</span>
                {rule.consequents.map((item, i) => (
                    <span key={i} className="text-sm font-medium px-3 py-1.5 rounded-xl text-white"
                        style={{ background: 'rgba(230,126,34,0.2)', border: '1px solid rgba(230,126,34,0.3)' }}>
                        {item}
                    </span>
                ))}
            </div>

            {/* Pricing */}
            <div className="flex items-center justify-between border-t pt-4" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                <div className="text-center">
                    <p className="text-xs text-white/40">Original</p>
                    <p className="font-semibold text-white/70 line-through text-sm">₹{rule.original_price}</p>
                </div>
                <div className="text-center">
                    <p className="text-xs text-white/40">Combo Price</p>
                    <p className="text-lg font-bold text-orange-400">₹{rule.combo_price}</p>
                </div>
                <div className="text-center">
                    <p className="text-xs text-white/40">You Save</p>
                    <p className="font-semibold text-green-400 text-sm">₹{savings.toFixed(0)}</p>
                </div>
                <div className="text-center">
                    <p className="text-xs text-white/40">Lift</p>
                    <p className="font-semibold text-purple-400 text-sm">{rule.lift}x</p>
                </div>
            </div>
        </div>
    );
}

export default function CombosPage() {
    const [combos, setCombos] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        combosApi.getAll()
            .then(setCombos)
            .catch(() => { })
            .finally(() => setLoading(false));
    }, []);

    const totalUplift = combos.reduce((s, c) => s + c.profit_uplift_pct, 0);
    const avgLift = combos.length ? (combos.reduce((s, c) => s + c.lift, 0) / combos.length).toFixed(2) : 0;

    return (
        <div className="p-8 space-y-8">
            <div className="glass-warm rounded-2xl p-6">
                <h2 className="text-2xl font-bold gradient-text mb-1">Combo Recommendations</h2>
                <p className="text-white/50 text-sm">Market Basket Analysis (Apriori) — frequently bought together items</p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                    { icon: <Layers size={18} />, label: 'Combos Found', value: combos.length, color: '#E67E22' },
                    { icon: <TrendingUp size={18} />, label: 'Avg Lift', value: `${avgLift}x`, color: '#9B59B6' },
                    { icon: <Package size={18} />, label: 'Avg Savings', value: `₹${combos.length ? Math.round((combos[0]?.original_price - combos[0]?.combo_price) || 0) : 0}`, color: '#27AE60' },
                    { icon: <Percent size={18} />, label: 'Total Uplift', value: `${totalUplift.toFixed(0)}%`, color: '#3498DB' },
                ].map((s, i) => (
                    <div key={i} className="glass rounded-2xl p-4 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${s.color}20` }}>
                            <span style={{ color: s.color }}>{s.icon}</span>
                        </div>
                        <div>
                            <p className="text-xs text-white/40">{s.label}</p>
                            <p className="font-bold text-lg text-white">{loading ? '—' : s.value}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Combo Grid */}
            {loading ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {[...Array(6)].map((_, i) => <div key={i} className="skeleton h-44 rounded-2xl" />)}
                </div>
            ) : combos.length === 0 ? (
                <div className="glass rounded-2xl p-12 text-center text-white/40">
                    No combo data. Run the Python ML pipeline first.
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {combos.map((rule, i) => <ComboCard key={i} rule={rule} rank={i + 1} />)}
                </div>
            )}
        </div>
    );
}
