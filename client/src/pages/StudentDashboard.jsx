import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import AuthContext from '../context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
    LayoutDashboard, LogOut, Clock, Calendar, Zap, Wifi, MapPin,
    Coffee, AlertCircle, TrendingUp, BookOpen, Settings, CreditCard
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { motion } from 'framer-motion';
import { cn } from "@/lib/utils";

const StudentDashboard = () => {
    const { user, logout } = useContext(AuthContext);
    const [isPunchedIn, setIsPunchedIn] = useState(false);
    const [elapsedTime, setElapsedTime] = useState(0);
    const [activeTab, setActiveTab] = useState('dashboard');
    const [windowWidth, setWindowWidth] = useState(window.innerWidth);

    useEffect(() => {
        const handleResize = () => setWindowWidth(window.innerWidth);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Fetch WiFi Config
    const [wifiConfig, setWifiConfig] = useState([]);
    const [invoices, setInvoices] = useState([]);

    useEffect(() => {
        const fetchConfig = async () => {
            try {
                const res = await axios.get('/api/config/wifi');
                if (Array.isArray(res.data)) {
                    setWifiConfig(res.data);
                } else {
                    setWifiConfig([res.data]);
                }
            } catch (err) {
                console.error("Error fetching wifi config", err);
            }
        };

        const fetchInvoices = async () => {
            try {
                const res = await axios.get('/api/auth/invoices/my');
                setInvoices(res.data);
            } catch (err) {
                console.error("Error fetching invoices", err);
            }
        };

        fetchConfig();
        if (activeTab === 'payments') {
            fetchInvoices();
        }
    }, [activeTab]);

    const [chartData, setChartData] = useState([]);

    // Fetch Analysis & Current Status
    const fetchAnalysis = async () => {
        try {
            const res = await axios.get('/api/attendance/analysis');
            setChartData(res.data.analysis);
            setIsPunchedIn(res.data.isPunchedIn);

            if (res.data.isPunchedIn && res.data.currentSessionStartTime) {
                const startTime = new Date(res.data.currentSessionStartTime).getTime();
                const now = new Date().getTime();
                const diffSeconds = Math.floor((now - startTime) / 1000);
                setElapsedTime(diffSeconds);
            } else {
                setElapsedTime(0);
            }
        } catch (err) {
            console.error("Error fetching analysis", err);
        }
    };

    useEffect(() => {
        fetchAnalysis();
        const interval = setInterval(fetchAnalysis, 60000); // 1. Refresh analysis every minute to keep chart updated? 
        // actually, we might want a local timer for display purposes ONLY, but synced with server start time
        return () => clearInterval(interval);
    }, []);

    // Timer Logic - Purely for display, synced with server start time
    useEffect(() => {
        let interval;
        if (isPunchedIn) {
            interval = setInterval(() => {
                setElapsedTime(prev => prev + 1);
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [isPunchedIn]);

    const formatTime = (s) => {
        const h = Math.floor(s / 3600).toString().padStart(2, '0');
        const m = Math.floor((s % 3600) / 60).toString().padStart(2, '0');
        const sec = (s % 60).toString().padStart(2, '0');
        return `${h}:${m}:${sec}`;
    };

    const handlePunchInOut = async () => {
        try {
            if (isPunchedIn) {
                await axios.post('/api/attendance/punch-out');
                setIsPunchedIn(false);
                setElapsedTime(0);
                await fetchAnalysis(); // Refresh chart immediately
            } else {
                await axios.post('/api/attendance/punch-in');
                setIsPunchedIn(true);
                setElapsedTime(0);
                await fetchAnalysis(); // Get correct start time
            }
        } catch (err) {
            console.error("Error punching in/out", err);
            alert("Failed to update status. Please try again.");
        }
    };



    const navItems = [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'seat', label: 'My Seat', icon: MapPin },
        { id: 'analysis', label: 'Analysis', icon: TrendingUp },
        { id: 'payments', label: 'Payments', icon: CreditCard },
        { id: 'settings', label: 'Settings', icon: Settings },
    ];

    const handleQuickAction = (label) => {
        if (label === 'My Invoices') setActiveTab('payments');
        // Add other actions here if needed
    };

    return (
        <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex">

            {/* Desktop Sidebar */}
            <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-slate-200 h-screen fixed">
                <div className="p-6 border-b border-slate-50 flex items-center gap-2">
                    <div className="bg-blue-600 p-1.5 rounded-lg">
                        <BookOpen className="h-5 w-5 text-white" />
                    </div>
                    <span className="font-bold text-lg tracking-tight text-slate-900">LibraryOS</span>
                </div>

                <nav className="flex-1 p-4 space-y-1">
                    {navItems.map((item) => (
                        <button
                            key={item.id}
                            onClick={() => setActiveTab(item.id)}
                            className={cn(
                                "flex items-center w-full px-4 py-3 text-sm font-medium rounded-lg transition-all",
                                activeTab === item.id
                                    ? "bg-blue-50 text-blue-700 shadow-sm"
                                    : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
                            )}
                        >
                            <item.icon className={cn("mr-3 h-5 w-5", activeTab === item.id ? "text-blue-600" : "text-slate-400")} />
                            {item.label}
                            {activeTab === item.id && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-600" />}
                        </button>
                    ))}
                </nav>

                <div className="p-4 border-t border-slate-50">
                    <div className="flex items-center gap-3 px-3 py-2 mb-2">
                        <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-xs">
                            {user?.name?.[0] || 'S'}
                        </div>
                        <div className="overflow-hidden">
                            <p className="text-sm font-bold truncate text-slate-900">{user?.name || "Student"}</p>
                            <p className="text-xs text-slate-500 truncate">Premium Plan</p>
                        </div>
                    </div>
                    <button onClick={logout} className="w-full flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                        <LogOut className="mr-3 h-4 w-4" /> Sign Out
                    </button>
                </div>
            </aside>

            {/* Mobile Bottom Nav */}
            <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex justify-around p-3 z-50 pb-safe">
                {navItems.slice(0, 4).map((item) => (
                    <button
                        key={item.id}
                        onClick={() => setActiveTab(item.id)}
                        className={cn("flex flex-col items-center p-2 rounded-lg", activeTab === item.id ? "text-blue-600" : "text-slate-400")}
                    >
                        <item.icon className="h-6 w-6" />
                    </button>
                ))}
            </div>

            {/* Main Content Area */}
            <main className="flex-1 lg:ml-64 p-4 lg:p-10 mb-20 lg:mb-0 max-w-[1600px] mx-auto">
                <header className="mb-8 flex justify-between items-center">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Focus Dashboard</h1>
                        <p className="text-slate-500 text-sm mt-1">Here's your productivity overview for today.</p>
                    </div>
                    <div className="hidden lg:flex gap-3">
                        <span className="bg-white border border-slate-200 px-3 py-1.5 rounded-full text-xs font-medium text-slate-600 shadow-sm flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" /> Library Open
                        </span>
                    </div>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {activeTab === 'dashboard' && (
                        <>

                            {/* Weekly Analysis Chart (Span 2) */}
                            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="md:col-span-2">
                                <Card className="h-full border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-base font-semibold text-slate-800">Weekly Focus Analysis</CardTitle>
                                        <CardDescription>Study hours over the last 7 days</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="h-[280px] w-full mt-4">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <AreaChart data={chartData}>
                                                    <defs>
                                                        <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="5%" stopColor="#2563EB" stopOpacity={0.1} />
                                                            <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                                                        </linearGradient>
                                                    </defs>
                                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} dy={10} />
                                                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                                                    <Tooltip
                                                        contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                                        itemStyle={{ color: '#1E293B', fontWeight: 600 }}
                                                    />
                                                    <Area type="monotone" dataKey="hours" stroke="#2563EB" strokeWidth={2} fillOpacity={1} fill="url(#colorHours)" />
                                                </AreaChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </CardContent>
                                </Card>
                            </motion.div>

                            {/* Digital Ticket Widget (Span 1) */}
                            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="md:col-span-1 flex flex-col gap-6">
                                <Card className="border border-slate-100 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full -mr-10 -mt-10" />
                                    <CardContent className="p-6 relative">
                                        <div className="flex justify-between items-start mb-6">
                                            <div>
                                                <p className="text-xs font-bold text-blue-600 uppercase tracking-wider mb-1">Reserved Seat</p>
                                                <h3 className="text-4xl font-bold text-slate-900">
                                                    {user?.currentSeat || user?.permanentSeat || 'None'}
                                                </h3>
                                            </div>
                                            <div className={cn(
                                                "px-3 py-1 rounded-full text-xs font-bold border",
                                                isPunchedIn ? "bg-green-50 text-green-700 border-green-100" : "bg-slate-100 text-slate-500 border-slate-200"
                                            )}>
                                                {isPunchedIn ? 'Active' : 'Inactive'}
                                            </div>
                                        </div>
                                        <div className="space-y-4">
                                            {wifiConfig.length > 0 ? (
                                                wifiConfig.map((wifi, idx) => (
                                                    <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100 mb-2 last:mb-0">
                                                        <div className="flex items-center gap-3">
                                                            <Wifi className="h-4 w-4 text-slate-500" />
                                                            <span className="text-sm font-medium text-slate-700">{wifi.ssid}</span>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-xs font-mono bg-white px-2 py-1 rounded border border-slate-200">{wifi.password}</span>
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="p-3 text-center text-sm text-slate-400 italic">No WiFi networks configured</div>
                                            )}

                                            <Button
                                                onClick={handlePunchInOut}
                                                className={cn(
                                                    "w-full h-12 text-base font-semibold shadow-sm transition-all active:scale-[0.98]",
                                                    isPunchedIn ? "bg-white border-2 border-red-500 text-red-600 hover:bg-red-50" : "bg-blue-600 hover:bg-blue-700 text-white"
                                                )}
                                            >
                                                {isPunchedIn ? (
                                                    <span className="flex items-center"><Clock className="mr-2 h-4 w-4 animate-pulse" /> Stop Session ({formatTime(elapsedTime)})</span>
                                                ) : (
                                                    <span className="flex items-center"><Zap className="mr-2 h-4 w-4" /> Punch In Now</span>
                                                )}
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>

                                {/* Leaderboard Widget */}
                                <Card className="flex-1 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm font-semibold text-slate-800">Top Students</CardTitle>
                                    </CardHeader>
                                    <CardContent className="p-0">
                                        {[1, 2, 3].map((i) => (
                                            <div key={i} className="flex items-center gap-3 px-6 py-3 hover:bg-slate-50 border-b border-slate-50 last:border-0 transition-colors cursor-pointer">
                                                <div className={cn(
                                                    "flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold",
                                                    i === 1 ? "bg-yellow-100 text-yellow-700" : i === 2 ? "bg-slate-200 text-slate-600" : "bg-orange-100 text-orange-700"
                                                )}>
                                                    {i}
                                                </div>
                                                <div className="text-sm font-medium text-slate-700">Student Name</div>
                                                <div className="ml-auto text-xs font-bold text-slate-500">{(40 - i * 2)}h</div>
                                            </div>
                                        ))}
                                    </CardContent>
                                </Card>
                            </motion.div>

                            {/* Quick Actions Row */}
                            <div className="md:col-span-3">
                                <h3 className="text-sm font-semibold text-slate-500 mb-4 px-1">Quick Actions</h3>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    {[
                                        { label: 'Extend Plan', icon: Calendar, color: 'text-blue-600', bg: 'bg-blue-50' },
                                        { label: 'Report Issue', icon: AlertCircle, color: 'text-orange-600', bg: 'bg-orange-50' },
                                        { label: 'Order Coffee', icon: Coffee, color: 'text-amber-700', bg: 'bg-amber-50' },
                                        { label: 'My Invoices', icon: CreditCard, color: 'text-green-600', bg: 'bg-green-50' },
                                    ].map((action, idx) => (
                                        <Card
                                            key={idx}
                                            onClick={() => handleQuickAction(action.label)}
                                            className="border border-slate-100 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all cursor-pointer group"
                                        >
                                            <CardContent className="p-4 flex items-center gap-4">
                                                <div className={cn("p-2.5 rounded-lg group-hover:scale-110 transition-transform", action.bg)}>
                                                    <action.icon className={cn("h-5 w-5", action.color)} />
                                                </div>
                                                <span className="font-semibold text-slate-700 text-sm">{action.label}</span>
                                            </CardContent>
                                        </Card>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}

                    {/* Payments/Invoices Tab */}
                    {activeTab === 'payments' && (
                        <div className="space-y-6 animate-in fade-in duration-300 md:col-span-3">
                            <div>
                                <h2 className="text-2xl font-bold text-slate-900">My Invoices</h2>
                                <p className="text-slate-500 text-sm">History of your subscription payments.</p>
                            </div>

                            <Card className="border border-slate-200 shadow-sm rounded-xl overflow-hidden">
                                <CardContent className="p-0">
                                    {invoices.length > 0 ? (
                                        <div className="w-full overflow-hidden">
                                            <table className="w-full text-left border-collapse">
                                                <thead>
                                                    <tr className="border-b border-slate-100 bg-slate-50/50">
                                                        <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Date</th>
                                                        <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Period</th>
                                                        <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-center">Method</th>
                                                        <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-center">Amount</th>
                                                        <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Status</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-50">
                                                    {invoices.map((invoice) => (
                                                        <tr key={invoice._id} className="group hover:bg-slate-50/30 transition-colors">
                                                            <td className="px-6 py-4 whitespace-nowrap">
                                                                <span className="font-bold text-slate-900 text-sm">
                                                                    {new Date(invoice.paymentDate).toLocaleDateString('en-US', {
                                                                        month: 'short', day: 'numeric', year: 'numeric'
                                                                    })}
                                                                </span>
                                                            </td>
                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                                                                {new Date(invoice.startDate).toLocaleDateString()} - {new Date(invoice.endDate).toLocaleDateString()}
                                                            </td>
                                                            <td className="px-6 py-4 whitespace-nowrap text-center">
                                                                <span className={cn(
                                                                    "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold",
                                                                    invoice.paymentMethod === 'Online'
                                                                        ? "bg-blue-50 text-blue-700"
                                                                        : "bg-emerald-50 text-emerald-700"
                                                                )}>
                                                                    {invoice.paymentMethod}
                                                                </span>
                                                            </td>
                                                            <td className="px-6 py-4 whitespace-nowrap text-center">
                                                                <span className="font-bold text-slate-900 text-sm">₹{invoice.amount}</span>
                                                            </td>
                                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 uppercase tracking-wide">
                                                                    PAID
                                                                </span>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    ) : (
                                        <div className="p-12 text-center text-slate-500">
                                            <CreditCard className="h-10 w-10 mx-auto text-slate-300 mb-3" />
                                            <p>No invoice history found.</p>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </div>
                    )}

                </div>
            </main >
        </div >
    );
};

export default StudentDashboard;
