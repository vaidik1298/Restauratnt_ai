import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Send, ShoppingCart, Trash2, CheckCircle, Sparkles, Globe, Volume2 } from 'lucide-react';
import { voice as voiceApi, orders as ordersApi } from '../api';

const DEMO_PHRASES = [
    "I want two paneer pizzas and one coke",
    "Do teen paneer tikka aur ek mango lassi",
    "Ek chicken burger, do classic fries aur ek pepsi",
    "I'd like a veg thali and two butter naans please",
    "Ek chocolate lava cake aur ek cold coffee",
];

const LANGUAGES = [
    { code: 'en', label: 'English', flag: '🇬🇧' },
    { code: 'hi', label: 'Hindi', flag: '🇮🇳' },
    { code: 'hinglish', label: 'Hinglish', flag: '🇮🇳' },
];

export default function VoiceCopilot() {
    const [transcript, setTranscript] = useState('');
    const [isListening, setIsListening] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [cart, setCart] = useState([]);
    const [upsells, setUpsells] = useState([]);
    const [confirmedKOT, setConfirmedKOT] = useState(null);
    const [lang, setLang] = useState('en');
    const [message, setMessage] = useState('');
    const [step, setStep] = useState('idle'); // idle | recognized | upsell | confirmed
    const recognitionRef = useRef(null);

    // Web Speech API setup
    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            const recognition = new SpeechRecognition();
            recognition.continuous = false;
            recognition.interimResults = true;
            recognition.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';

            recognition.onresult = (e) => {
                const t = Array.from(e.results).map(r => r[0].transcript).join('');
                setTranscript(t);
            };
            recognition.onend = () => setIsListening(false);
            recognitionRef.current = recognition;
        }
        return () => recognitionRef.current?.abort();
    }, [lang]);

    const toggleMic = () => {
        if (isListening) {
            recognitionRef.current?.stop();
            setIsListening(false);
        } else {
            setTranscript('');
            setCart([]);
            setUpsells([]);
            setConfirmedKOT(null);
            setStep('idle');
            try {
                recognitionRef.current?.start();
                setIsListening(true);
            } catch {
                setIsListening(false);
            }
        }
    };

    const useDemoPhrase = (phrase) => {
        setTranscript(phrase);
        setStep('idle');
        setCart([]);
        setUpsells([]);
        setConfirmedKOT(null);
    };

    const parseOrder = async () => {
        if (!transcript.trim()) return;
        setIsProcessing(true);
        setMessage('');
        try {
            const result = await voiceApi.parse(transcript, lang);
            if (result.recognized_items?.length) {
                setCart(result.recognized_items);
                setMessage(result.message);
                setStep('recognized');
                // Fetch upsells
                const upsellData = await voiceApi.upsell(result.recognized_items);
                if (upsellData.upsell_suggestions?.length) {
                    setUpsells(upsellData.upsell_suggestions);
                    setStep('upsell');
                }
            } else {
                setMessage(result.message || 'No items recognised. Please try again.');
                setStep('idle');
            }
        } catch {
            setMessage('Could not connect to AI engine. Please ensure the backend is running.');
        } finally {
            setIsProcessing(false);
        }
    };

    const confirmOrder = async () => {
        if (!cart.length) return;
        setIsProcessing(true);
        try {
            const result = await voiceApi.confirm({ cart_items: cart, source: 'VOICE_ORDER' });
            if (result.success) {
                setConfirmedKOT(result.kot);
                setStep('confirmed');
                // Also persist to orders store
                await ordersApi.create({
                    items: cart.map(i => ({ item: i.item, qty: i.qty, price: i.price })),
                    source: 'VOICE_ORDER',
                });
            }
        } catch {
            setMessage('Failed to confirm order. Check backend connection.');
        } finally {
            setIsProcessing(false);
        }
    };

    const removeFromCart = (idx) => setCart(prev => prev.filter((_, i) => i !== idx));
    const updateQty = (idx, qty) => {
        if (qty < 1) return removeFromCart(idx);
        setCart(prev => prev.map((item, i) => i === idx ? { ...item, qty } : item));
    };
    const addUpsell = (itemName) => {
        const MENU_PRICES = { 'Coke': 60, 'Pepsi': 60, 'Classic Fries': 79, 'Mango Lassi': 89, 'Garlic Bread': 89 };
        const price = MENU_PRICES[itemName] || 79;
        setCart(prev => [...prev, { item: itemName, qty: 1, price }]);
        setUpsells([]);
        setStep('recognized');
    };

    const resetAll = () => {
        setTranscript('');
        setCart([]);
        setUpsells([]);
        setConfirmedKOT(null);
        setStep('idle');
        setMessage('');
    };

    const cartTotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
    const cartTax = Math.round(cartTotal * 0.05);

    return (
        <div className="p-8 space-y-6">
            {/* Header */}
            <div className="glass-warm rounded-2xl p-6">
                <div className="flex items-center justify-between flex-wrap gap-4">
                    <div>
                        <h2 className="text-2xl font-bold gradient-text mb-1">Voice Ordering Copilot</h2>
                        <p className="text-white/50 text-sm">Speak your order in English, Hindi, or Hinglish — AI parses it instantly</p>
                    </div>
                    {/* Language selector */}
                    <div className="flex items-center gap-2">
                        <Globe size={14} className="text-white/40" />
                        {LANGUAGES.map(l => (
                            <button key={l.code} onClick={() => setLang(l.code)}
                                className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${lang === l.code ? 'text-white' : 'text-white/40 hover:text-white/70'}`}
                                style={lang === l.code ? { background: 'linear-gradient(135deg,#C0392B,#E67E22)' } : { background: 'rgba(255,255,255,0.06)' }}>
                                {l.flag} {l.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left: Mic + Transcript */}
                <div className="space-y-5">
                    {/* Mic Panel */}
                    <div className="glass rounded-2xl p-8 flex flex-col items-center gap-6">
                        {/* Pulsing mic button */}
                        <div className="relative">
                            {isListening && (
                                <>
                                    <div className="absolute inset-0 rounded-full animate-ping" style={{ background: 'rgba(192,57,43,0.3)' }} />
                                    <div className="absolute -inset-4 rounded-full animate-ping" style={{ background: 'rgba(192,57,43,0.15)', animationDelay: '0.3s' }} />
                                </>
                            )}
                            <button onClick={toggleMic}
                                className="relative w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 active:scale-95"
                                style={{
                                    background: isListening
                                        ? 'linear-gradient(135deg,#C0392B,#922B21)'
                                        : 'linear-gradient(135deg,#C0392B,#E67E22)',
                                    boxShadow: isListening ? '0 0 40px rgba(192,57,43,0.6)' : '0 8px 32px rgba(192,57,43,0.3)',
                                }}>
                                {isListening
                                    ? <MicOff size={36} className="text-white" />
                                    : <Mic size={36} className="text-white" />}
                            </button>
                        </div>

                        <div className="text-center">
                            <p className="font-semibold text-white/80">
                                {isListening ? '🎙️ Listening...' : 'Tap to speak your order'}
                            </p>
                            <p className="text-xs text-white/40 mt-1">
                                {isListening ? 'Speak clearly — say items and quantities' : 'Or type your order below'}
                            </p>
                        </div>

                        {/* Transcript input */}
                        <div className="w-full space-y-3">
                            <textarea
                                value={transcript}
                                onChange={e => setTranscript(e.target.value)}
                                rows={3}
                                placeholder='e.g. "I want two paneer pizzas and one coke"'
                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white/80 text-sm outline-none resize-none placeholder-white/20 focus:border-orange-500/40 transition-colors"
                            />
                            <div className="flex gap-2">
                                <button onClick={parseOrder} disabled={isProcessing || !transcript.trim()}
                                    className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-sm transition-all disabled:opacity-40"
                                    style={{ background: 'linear-gradient(135deg,#C0392B,#E67E22)', color: 'white' }}>
                                    <Send size={15} />
                                    {isProcessing ? 'Parsing...' : 'Parse Order'}
                                </button>
                                <button onClick={resetAll} className="px-4 py-2.5 rounded-xl text-white/50 hover:text-white/80 transition-colors" style={{ background: 'rgba(255,255,255,0.06)' }}>
                                    <Trash2 size={15} />
                                </button>
                            </div>
                        </div>

                        {message && (
                            <div className={`w-full text-xs px-4 py-2.5 rounded-xl ${step === 'idle' ? 'text-red-400 bg-red-500/10 border border-red-500/20' : 'text-green-400 bg-green-500/10 border border-green-500/20'}`}>
                                {message}
                            </div>
                        )}
                    </div>

                    {/* Demo phrases */}
                    <div className="glass rounded-2xl p-5">
                        <h3 className="text-xs font-semibold text-white/40 uppercase tracking-widest mb-3 flex items-center gap-2">
                            <Volume2 size={12} /> Try These Demo Phrases
                        </h3>
                        <div className="space-y-2">
                            {DEMO_PHRASES.map((phrase, i) => (
                                <button key={i} onClick={() => useDemoPhrase(phrase)}
                                    className="w-full text-left text-xs px-3 py-2 rounded-lg text-white/60 hover:text-white/90 hover:bg-white/5 transition-all truncate">
                                    "{phrase}"
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Right: Cart + Upsell + KOT */}
                <div className="space-y-5">
                    {/* Cart */}
                    <div className="glass rounded-2xl overflow-hidden">
                        <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                            <h3 className="text-sm font-semibold text-white/80 flex items-center gap-2">
                                <ShoppingCart size={15} className="text-orange-400" /> Recognised Order
                            </h3>
                            <span className="text-xs text-white/40">{cart.length} item{cart.length !== 1 ? 's' : ''}</span>
                        </div>

                        {cart.length === 0 ? (
                            <div className="p-8 text-center text-white/30 text-sm">
                                <ShoppingCart size={32} className="mx-auto mb-2 opacity-30" />
                                Speak or type your order to get started
                            </div>
                        ) : (
                            <div className="p-4 space-y-3">
                                {cart.map((item, i) => (
                                    <div key={i} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.04)' }}>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-white/90 truncate">{item.item}</p>
                                            <p className="text-xs text-white/40">₹{item.price} each</p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button onClick={() => updateQty(i, item.qty - 1)}
                                                className="w-7 h-7 rounded-lg text-white/60 hover:text-white flex items-center justify-center text-lg font-bold transition-colors"
                                                style={{ background: 'rgba(255,255,255,0.08)' }}>−</button>
                                            <span className="text-sm font-semibold text-white w-5 text-center">{item.qty}</span>
                                            <button onClick={() => updateQty(i, item.qty + 1)}
                                                className="w-7 h-7 rounded-lg text-white/60 hover:text-white flex items-center justify-center text-lg font-bold transition-colors"
                                                style={{ background: 'rgba(255,255,255,0.08)' }}>+</button>
                                        </div>
                                        <p className="text-sm font-semibold text-orange-400 w-16 text-right">
                                            ₹{item.price * item.qty}
                                        </p>
                                        <button onClick={() => removeFromCart(i)} className="text-white/30 hover:text-red-400 transition-colors">
                                            <Trash2 size={13} />
                                        </button>
                                    </div>
                                ))}

                                {/* Totals */}
                                <div className="border-t pt-3 space-y-1" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                                    <div className="flex justify-between text-xs text-white/40">
                                        <span>Subtotal</span><span>₹{cartTotal}</span>
                                    </div>
                                    <div className="flex justify-between text-xs text-white/40">
                                        <span>GST (5%)</span><span>₹{cartTax}</span>
                                    </div>
                                    <div className="flex justify-between text-sm font-bold text-white mt-2">
                                        <span>Total</span><span className="text-orange-400">₹{cartTotal + cartTax}</span>
                                    </div>
                                </div>

                                <button onClick={confirmOrder} disabled={isProcessing || step === 'confirmed'}
                                    className="w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-40 mt-2"
                                    style={{ background: 'linear-gradient(135deg,#27AE60,#1e8449)', color: 'white' }}>
                                    <CheckCircle size={15} />
                                    {isProcessing ? 'Confirming...' : 'Confirm & Send to Kitchen'}
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Upsell Banner */}
                    {upsells.length > 0 && step !== 'confirmed' && (
                        <div className="glass rounded-2xl p-5 border" style={{ borderColor: 'rgba(230,126,34,0.3)' }}>
                            <div className="flex items-center gap-2 mb-3">
                                <Sparkles size={15} className="text-orange-400" />
                                <h3 className="text-sm font-semibold text-orange-400">AI Upsell Suggestion</h3>
                            </div>
                            {upsells.map((u, i) => (
                                <div key={i} className="mb-3">
                                    <p className="text-sm text-white/70 mb-2">🤖 {u.message}</p>
                                    {u.savings > 0 && (
                                        <p className="text-xs text-green-400 mb-2">💰 Save ₹{u.savings} with this combo!</p>
                                    )}
                                    <div className="flex flex-wrap gap-2">
                                        {u.items.map((item, j) => (
                                            <button key={j} onClick={() => addUpsell(item)}
                                                className="text-xs px-3 py-1.5 rounded-lg font-medium text-white transition-all hover:scale-105"
                                                style={{ background: 'rgba(230,126,34,0.25)', border: '1px solid rgba(230,126,34,0.4)' }}>
                                                + Add {item}
                                            </button>
                                        ))}
                                        <button onClick={() => setUpsells([])}
                                            className="text-xs px-3 py-1.5 rounded-lg text-white/40 hover:text-white/70 transition-colors"
                                            style={{ background: 'rgba(255,255,255,0.05)' }}>
                                            No thanks
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* KOT Card */}
                    {confirmedKOT && (
                        <div className="glass rounded-2xl overflow-hidden border" style={{ borderColor: 'rgba(39,174,96,0.3)' }}>
                            <div className="px-5 py-4 border-b flex items-center gap-2"
                                style={{ borderColor: 'rgba(39,174,96,0.2)', background: 'rgba(39,174,96,0.1)' }}>
                                <CheckCircle size={16} className="text-green-400" />
                                <h3 className="text-sm font-semibold text-green-400">Kitchen Order Ticket (KOT)</h3>
                                <span className="ml-auto text-xs text-white/40">{confirmedKOT.kot_id}</span>
                            </div>
                            <div className="p-5 space-y-3">
                                <div className="grid grid-cols-2 gap-2 text-xs">
                                    <div className="text-white/40">Order ID</div>
                                    <div className="text-white/80 font-mono">{confirmedKOT.order_id}</div>
                                    <div className="text-white/40">Table</div>
                                    <div className="text-white/80">{confirmedKOT.table_number}</div>
                                    <div className="text-white/40">Source</div>
                                    <div className="text-green-400 font-semibold">VOICE ORDER</div>
                                    <div className="text-white/40">Time</div>
                                    <div className="text-white/80">{new Date(confirmedKOT.timestamp).toLocaleTimeString()}</div>
                                </div>
                                <div className="border-t pt-3 space-y-1" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                                    {confirmedKOT.items.map((item, i) => (
                                        <div key={i} className="flex justify-between text-sm">
                                            <span className="text-white/70">{item.qty}× {item.item}</span>
                                            <span className="text-white/60">₹{item.subtotal}</span>
                                        </div>
                                    ))}
                                    <div className="flex justify-between text-sm font-bold text-white pt-2 border-t" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                                        <span>Total (incl. GST)</span>
                                        <span className="text-green-400">₹{confirmedKOT.total}</span>
                                    </div>
                                </div>
                                <pre className="text-xs text-white/30 bg-black/20 rounded-lg p-3 overflow-auto max-h-32">
                                    {JSON.stringify({ kot_id: confirmedKOT.kot_id, items: confirmedKOT.items, total: confirmedKOT.total }, null, 2)}
                                </pre>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}