import React, { useEffect, useState, useCallback } from 'react';
import { ClipboardList, RefreshCw, Mic, Monitor, Clock, CheckCircle, ChefHat, Utensils, Eye } from 'lucide-react';
import { orders as ordersApi } from '../api';

const STATUS_META = {
    CONFIRMED:  { color: '#3498DB', label: 'Confirmed', icon: <CheckCircle size={12} /> },
    PREPARING:  { color: '#E67E22', label: 'Preparing', icon: <ChefHat size={12} /> },
    READY:      { color: '#27AE60', label: 'Ready',     icon: <Utensils size={12} /> },
    SERVED:     { color: '#9B59B6', label: 'Served',    icon: <CheckCircle size={12} /> },
};

const STATUS_FLOW = ['CONFIRMED', 'PREPARING', 'READY', 'SERVED'];

function StatusBadge({ status }) {
    const meta = STATUS_META[status] || STATUS_META.CONFIRMED;
    return (
        <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium"
            style={{ background: `${meta.color}20`, color: meta.color, border: `1px solid ${meta.color}40` }}>
            {meta.icon} {meta.label}
        </span>
    );
}

function SourceBadge({ source }) {
    return (
        <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium"
            style={source === 'VOICE_ORDER'
                ? { background: 'rgba(192,57,43,0.2)', color: '#E67E22', border: '1px solid rgba(230,126,34,0.3)' }
                : { background: 'rgba(52,152,219,0.15)', color: '#3498DB', border: '1px solid rgba(52,152,219,0.3)' }}>
            {source === 'VOICE_ORDER' ? <Mic size={10} /> : <Monitor size={10} />}
            {source === 'VOICE_ORDER' ? 'Voice' : 'POS'}
        </span>
    );
}

function OrderCard({ order, onStatusChange, onViewKOT }) {
    const elapsed = Math.round((Date.now() - new Date(order.timestamp)) / 60000);
    const currentIdx = STATUS_FLOW.indexOf(order.status);
    const nextStatus = STATUS_FLOW[currentIdx + 1];

    return (
        <div className="glass rounded-2xl overflow-hidden hover:border-orange-500/20 transition-all"
            style={{ border: '1px solid rgba(255,255,255,0.06)' }}>
            {/* Header */}
            <div className="px-5 py-3 border-b flex items-center justify-between flex-wrap gap-2"
                style={{ borderColor: 'rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.02)' }}>
                <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-white/90">{order.order_id}</span>
                    <SourceBadge source={order.source} />
                    <StatusBadge status={order.status} />
                </div>
                <div className="flex items-center gap-3 text-xs text-white/40">
                    <Clock size={11} />
                    {elapsed < 1 ? 'Just now' : `${elapsed}m ago`}
                    <span className="text-white/20">|</span>
                    Table: <span className="text-white/70">{order.table_number}</span>
                    <span className="text-white/20">|</span>
                    {order.customer_name}
                </div>
            </div>

            {/* Items */}
            <div className="px-5 py-4 space-y-1.5">
                {order.items.map((item, i) => (
                    <div key={i} className="flex justify-between text-sm">
                        <span className="text-white/70">{item.qty}× {item.item}</span>
                        <span className="text-white/40">₹{item.price * item.qty}</span>
                    </div>
                ))}
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t flex items-center justify-between"
                style={{ borderColor: 'rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.02)' }}>
                <div>
                    <span className="text-xs text-white/40 mr-2">Total</span>
                    <span className="font-bold text-orange-400">₹{order.total}</span>
                </div>
                <div className="flex gap-2">
                    <button onClick={() => onViewKOT(order.order_id)}
                        className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg text-white/60 hover:text-white/90 transition-colors"
                        style={{ background: 'rgba(255,255,255,0.06)' }}>
                        <Eye size={12} /> KOT
                    </button>
                    {nextStatus && (
                        <button onClick={() => onStatusChange(order.order_id, nextStatus)}
                            className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg font-medium text-white transition-all"
                            style={{ background: `${STATUS_META[nextStatus]?.color}25`, border: `1px solid ${STATUS_META[nextStatus]?.color}40`, color: STATUS_META[nextStatus]?.color }}>
                            → {STATUS_META[nextStatus]?.label}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

export default function OrderMonitor() {
    const [orderList, setOrderList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedKOT, setSelectedKOT] = useState(null);
    const [kotLoading, setKotLoading] = useState(false);
    const [filterStatus, setFilterStatus] = useState('All');
    const [autoRefresh, setAutoRefresh] = useState(true);

    const fetchOrders = useCallback(() => {
        ordersApi.getAll()
            .then(data => { setOrderList(data || []); setLoading(false); })
            .catch(() => setLoading(false));
    }, []);

    useEffect(() => {
        fetchOrders();
        let interval;
        if (autoRefresh) interval = setInterval(fetchOrders, 15000);
        return () => clearInterval(interval);
    }, [fetchOrders, autoRefresh]);

    const handleStatusChange = async (orderId, newStatus) => {
        try {
            await ordersApi.setStatus(orderId, newStatus);
            setOrderList(prev => prev.map(o => o.order_id === orderId ? { ...o, status: newStatus } : o));
        } catch { }
    };

    const handleViewKOT = async (orderId) => {
        setKotLoading(true);
        try {
            const kot = await ordersApi.getKOT(orderId);
            setSelectedKOT(kot);
        } catch { }
        setKotLoading(false);
    };

    const filtered = filterStatus === 'All' ? orderList : orderList.filter(o => o.status === filterStatus);
    const counts = STATUS_FLOW.reduce((acc, s) => {
        acc[s] = orderList.filter(o => o.status === s).length;
        return acc;
    }, {});

    return (
        <div className="p-8 space-y-6">
            {/* Header */}
            <div className="glass-warm rounded-2xl p-6">
                <div className="flex items-center justify-between flex-wrap gap-3">
                    <div>
                        <h2 className="text-2xl font-bold gradient-text mb-1">Order Monitor</h2>
                        <p className="text-white/50 text-sm">Live order feed — voice + POS orders in real time</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <label className="flex items-center gap-2 text-xs text-white/50 cursor-pointer">
                            <input type="checkbox" checked={autoRefresh} onChange={e => setAutoRefresh(e.target.checked)}
                                className="rounded" />
                            Auto-refresh (15s)
                        </label>
                        <button onClick={fetchOrders}
                            className="flex items-center gap-2 text-xs px-4 py-2 rounded-lg text-white/70 hover:text-white transition-colors"
                            style={{ background: 'rgba(255,255,255,0.08)' }}>
                            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
                            Refresh
                        </button>
                    </div>
                </div>
            </div>

            {/* Status summary */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {STATUS_FLOW.map(status => {
                    const meta = STATUS_META[status];
                    return (
                        <button key={status} onClick={() => setFilterStatus(filterStatus === status ? 'All' : status)}
                            className="glass rounded-2xl p-4 flex items-center gap-3 transition-all hover:scale-[1.02] text-left"
                            style={filterStatus === status ? { border: `1px solid ${meta.color}50`, background: `${meta.color}10` } : {}}>
                            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                                style={{ background: `${meta.color}20` }}>
                                <span style={{ color: meta.color }}>{meta.icon}</span>
                            </div>
                            <div>
                                <p className="text-xs text-white/40">{meta.label}</p>
                                <p className="text-2xl font-bold" style={{ color: meta.color }}>{counts[status] || 0}</p>
                            </div>
                        </button>
                    );
                })}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                {/* Orders feed */}
                <div className="xl:col-span-2 space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-white/60 uppercase tracking-widest flex items-center gap-2">
                            <ClipboardList size={14} className="text-orange-400" /> Orders
                            {filterStatus !== 'All' && <span className="text-orange-400">({filterStatus})</span>}
                        </h3>
                        <span className="text-xs text-white/30">{filtered.length} total</span>
                    </div>

                    {loading ? (
                        <div className="space-y-4">
                            {[...Array(4)].map((_, i) => <div key={i} className="skeleton h-44 rounded-2xl" />)}
                        </div>
                    ) : filtered.length === 0 ? (
                        <div className="glass rounded-2xl p-12 text-center text-white/30">
                            <ClipboardList size={40} className="mx-auto mb-3 opacity-30" />
                            No orders in this status.
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {filtered.map(order => (
                                <OrderCard
                                    key={order.order_id}
                                    order={order}
                                    onStatusChange={handleStatusChange}
                                    onViewKOT={handleViewKOT}
                                />
                            ))}
                        </div>
                    )}
                </div>

                {/* KOT Panel */}
                <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-white/60 uppercase tracking-widest flex items-center gap-2">
                        <ChefHat size={14} className="text-orange-400" /> Kitchen Order Ticket
                    </h3>

                    {kotLoading ? (
                        <div className="skeleton h-96 rounded-2xl" />
                    ) : selectedKOT ? (
                        <div className="glass rounded-2xl overflow-hidden border" style={{ borderColor: 'rgba(230,126,34,0.2)' }}>
                            <div className="px-5 py-4 border-b" style={{ borderColor: 'rgba(255,255,255,0.06)', background: 'rgba(230,126,34,0.08)' }}>
                                <p className="text-xs text-orange-400 font-bold uppercase tracking-widest">{selectedKOT.kot_id}</p>
                                <p className="text-white/60 text-sm mt-0.5">{selectedKOT.order_id} · Table {selectedKOT.table_number}</p>
                            </div>

                            <div className="p-5 space-y-3">
                                <div className="space-y-2">
                                    {selectedKOT.items.map((item, i) => (
                                        <div key={i} className="flex justify-between text-sm">
                                            <span className="text-white/80 font-medium">{item.qty}× {item.item}</span>
                                            <span className="text-white/50">₹{item.subtotal}</span>
                                        </div>
                                    ))}
                                </div>

                                <div className="border-t pt-3 space-y-1 text-xs" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                                    <div className="flex justify-between text-white/40">
                                        <span>Subtotal</span><span>₹{selectedKOT.subtotal}</span>
                                    </div>
                                    <div className="flex justify-between text-white/40">
                                        <span>GST (5%)</span><span>₹{selectedKOT.tax}</span>
                                    </div>
                                    <div className="flex justify-between font-bold text-sm text-white pt-1">
                                        <span>Total</span>
                                        <span className="text-orange-400">₹{selectedKOT.total}</span>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between text-xs pt-2">
                                    <StatusBadge status={selectedKOT.status} />
                                    <span className="text-white/30">{new Date(selectedKOT.printed_at).toLocaleTimeString()}</span>
                                </div>

                                <div className="mt-3">
                                    <p className="text-xs text-white/30 mb-2 uppercase tracking-widest">Raw JSON</p>
                                    <pre className="text-xs text-white/30 bg-black/20 rounded-lg p-3 overflow-auto max-h-40">
                                        {JSON.stringify(selectedKOT, null, 2)}
                                    </pre>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="glass rounded-2xl p-10 text-center text-white/30 text-sm">
                            <ChefHat size={36} className="mx-auto mb-2 opacity-30" />
                            Click "KOT" on any order to view the Kitchen Order Ticket
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}