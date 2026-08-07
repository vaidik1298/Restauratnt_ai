import React from 'react';
import { BrowserRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import {
    LayoutDashboard, UtensilsCrossed, Layers, TrendingUp,
    Mic, ClipboardList, ChefHat, Activity
} from 'lucide-react';

import Dashboard from './pages/Dashboard';
import MenuAnalytics from './pages/MenuAnalytics';
import CombosPage from './pages/CombosPage';
import PricingPage from './pages/PricingPage';
import VoiceCopilot from './pages/VoiceCopilot';
import OrderMonitor from './pages/OrderMonitor';

const NAV = [
    { to: '/', icon: <LayoutDashboard size={18} />, label: 'Dashboard' },
    { to: '/menu', icon: <UtensilsCrossed size={18} />, label: 'Menu Analytics' },
    { to: '/combos', icon: <Layers size={18} />, label: 'Combos' },
    { to: '/pricing', icon: <TrendingUp size={18} />, label: 'Pricing' },
    { to: '/voice', icon: <Mic size={18} />, label: 'Voice Copilot' },
    { to: '/orders', icon: <ClipboardList size={18} />, label: 'Orders' },
];

function Sidebar() {
    return (
        <aside className="fixed left-0 top-0 h-screen w-56 flex flex-col z-40"
            style={{
                background: 'linear-gradient(180deg,#1a0a0a 0%,#0f0505 100%)',
                borderRight: '1px solid rgba(192,57,43,0.2)'
            }}>

            {/* Logo */}
            <div className="flex items-center gap-3 px-5 py-6 border-b" style={{ borderColor: 'rgba(192,57,43,0.2)' }}>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{ background: 'linear-gradient(135deg,#C0392B,#E67E22)' }}>
                    <ChefHat size={18} className="text-white" />
                </div>
                <div>
                    <div className="font-bold text-sm leading-tight gradient-text">RestaurantAI</div>
                    <div className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>Revenue Intelligence</div>
                </div>
            </div>

            {/* Nav */}
            <nav className="flex-1 px-3 py-4 space-y-1">
                {NAV.map(n => (
                    <NavLink key={n.to} to={n.to} end={n.to == '/'}
                        className={({ isActive }) =>
                            `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${isActive ? 'nav-active' : 'text-white/50 hover:text-white/80 hover:bg-white/5'
                            }`
                        }>
                        {n.icon}
                        {n.label}
                    </NavLink>
                ))}
            </nav>

            {/* Status pill */}
            <div className="px-4 py-4 border-t" style={{ borderColor: 'rgba(192,57,43,0.2)' }}>
                <div className="flex items-center gap-2 text-xs text-white/40">
                    <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                    AI Engine Active
                </div>
            </div>
        </aside>
    );
}

function TopBar() {
    const loc = useLocation();
    const labels = {
        '/': 'Dashboard', '/menu': 'Menu Analytics', '/combos': 'Combo Recommendations',
        '/pricing': 'Price Optimization', '/voice': 'Voice Copilot', '/orders': 'Order Monitor'
    };
    return (
        <header className="fixed top-0 left-56 right-0 h-16 flex items-center justify-between px-8 z-30"
            style={{
                background: 'rgba(15,5,5,0.8)', backdropFilter: 'blur(12px)',
                borderBottom: '1px solid rgba(255,255,255,0.06)'
            }}>
            <div className="flex items-center gap-3">
                <Activity size={16} className="text-orange-400" />
                <h1 className="text-base font-semibold text-white/90">{labels[loc.pathname] || 'Restaurant AI'}</h1>
            </div>
            <div className="flex items-center gap-3">
                <div className="text-xs px-3 py-1.5 rounded-lg" style={{ background: 'rgba(192,57,43,0.15)', color: '#E67E22', border: '1px solid rgba(230,126,34,0.2)' }}>
                    Live Demo Mode
                </div>
            </div>
        </header>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <div className="flex">
                <Sidebar />
                <div className="flex-1 ml-56">
                    <TopBar />
                    <main className="pt-16 min-h-screen">
                        <Routes>
                            <Route path="/" element={<Dashboard />} />
                            <Route path="/menu" element={<MenuAnalytics />} />
                            <Route path="/combos" element={<CombosPage />} />
                            <Route path="/pricing" element={<PricingPage />} />
                            <Route path="/voice" element={<VoiceCopilot />} />
                            <Route path="/orders" element={<OrderMonitor />} />
                        </Routes>
                    </main>
                </div>
            </div>
        </BrowserRouter>
    );
}
