import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import AuthContext from '../context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
    LayoutDashboard, Users, MessageSquare, LogOut, Search, Bell, Settings,
    MoreHorizontal, DollarSign, Filter, Download, TrendingUp
} from 'lucide-react';
import { cn } from "@/lib/utils";


const OwnerDashboard = () => {
    const { logout } = useContext(AuthContext);
    const [stats, setStats] = useState({ activeStudents: 0, revenue: 0 });
    const [seats, setSeats] = useState([]);
    const [users, setUsers] = useState([]);
    const [pricing, setPricing] = useState({ 'Reserved': 0, 'Unreserved': 0, '6 Hours': 0 });
    const [activeTab, setActiveTab] = useState('overview');
    const [isMapModalOpen, setIsMapModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState('');
    const [selectedSeat, setSelectedSeat] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [userIsWiFiModalOpen, setUserIsWiFIModalOpen] = useState(false);
    const [wifiConfig, setWifiConfig] = useState([]); // Array of networks
    const [isAddStudentModalOpen, setIsAddStudentModalOpen] = useState(false);

    // Filter State
    const [searchTerm, setSearchTerm] = useState('');
    const [filterPlan, setFilterPlan] = useState('All');

    // Renewal Modal State
    const [isRenewModalOpen, setIsRenewModalOpen] = useState(false);
    const [renewalData, setRenewalData] = useState({
        studentId: '',
        name: '',
        amount: 0,
        duration: 1,
        paymentMethod: 'Cash'
    });

    const handleUpdatePricing = async (e) => {
        e.preventDefault();
        try {
            await axios.put('/api/config/pricing', pricing);
            alert('Pricing updated successfully!');
            fetchData();
        } catch (error) {
            console.error(error);
            alert('Failed to update pricing');
        }
    };

    const handleAddStudent = async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const studentData = {
            name: formData.get('name'),
            phone: formData.get('phone'),
            planType: formData.get('planType')
        };

        try {
            await axios.post('/api/auth/users', studentData);
            alert('Student added successfully!');
            setIsAddStudentModalOpen(false);
            fetchData();
        } catch (error) {
            console.error(error);
            alert('Failed to add student: ' + (error.response?.data?.message || 'Unknown error'));
        }
    };

    const handleRenewClick = (user) => {
        // Default amount based on plan type
        const planPrice = Number(pricing[user.planType]) || 0;
        setRenewalData({
            studentId: user._id,
            name: user.name,
            amount: planPrice,
            duration: 1,
            paymentMethod: 'Cash'
        });
        setIsRenewModalOpen(true);
    };

    const submitRenewal = async (e) => {
        e.preventDefault();
        try {
            await axios.post(`/api/auth/users/${renewalData.studentId}/renew`, {
                amount: Number(renewalData.amount),
                durationMonths: Number(renewalData.duration),
                paymentMethod: renewalData.paymentMethod
            });
            alert('Subscription renewed successfully!');
            setIsRenewModalOpen(false);
            fetchData();
        } catch (error) {
            console.error(error);
            alert('Failed to renew subscription');
        }
    };

    // Helper to check if user is expiring soon (<= 2 days) or expired
    const isCritical = (user) => {
        if (!user.renewalDate) return false;
        const renewal = new Date(user.renewalDate);
        const now = new Date();
        const twoDaysFromNow = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
        return renewal <= twoDaysFromNow;
    };

    const filteredUsers = users
        .filter(user => {
            const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                user.phone.includes(searchTerm);
            const matchesPlan = filterPlan === 'All' || user.planType === filterPlan;
            return matchesSearch && matchesPlan;
        })
        .sort((a, b) => {
            const aCritical = isCritical(a);
            const bCritical = isCritical(b);

            // If both are critical, sort by renewal date (oldest/most urgent first)
            if (aCritical && bCritical) {
                return new Date(a.renewalDate) - new Date(b.renewalDate);
            }

            // If only one is critical, that one goes first
            if (aCritical) return -1;
            if (bCritical) return 1;

            // Otherwise, sort by registration date (newest first)
            return new Date(b.registrationDate || 0) - new Date(a.registrationDate || 0);
        });

    const fetchData = async () => {
        try {
            const seatsRes = await axios.get('/api/seats');
            const usersRes = await axios.get('/api/auth/users');
            const pricingRes = await axios.get('/api/config/pricing');
            const wifiRes = await axios.get('/api/config/wifi');

            setSeats(seatsRes.data);
            setUsers(usersRes.data);
            setPricing(pricingRes.data);

            // Ensure wifiConfig is an array
            if (Array.isArray(wifiRes.data)) {
                setWifiConfig(wifiRes.data);
            } else {
                setWifiConfig([wifiRes.data]);
            }

            // Calculate stats
            const active = seatsRes.data.filter(s => s.isReserved).length;

            // Calculate Revenue
            const currentPricing = pricingRes.data;
            const revenue = usersRes.data.reduce((acc, user) => {
                const price = Number(currentPricing[user.planType]) || 0;
                return acc + price;
            }, 0);

            setStats({ activeStudents: active, revenue });
        } catch (error) {
            console.error("Error fetching data", error);
        }
    };

    useEffect(() => {
        fetchData();
        // Poll for updates every 30 seconds
        const interval = setInterval(fetchData, 30000);
        return () => clearInterval(interval);
    }, []);

    const handleMapSeat = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            await axios.post('/api/seats/map', {
                userId: selectedUser,
                seatIdentifier: selectedSeat
            });
            setIsMapModalOpen(false);
            setSelectedUser('');
            setSelectedSeat('');
            fetchData(); // Refresh data
        } catch (error) {
            alert(error.response?.data?.message || 'Error mapping seat');
        } finally {
            setIsLoading(false);
        }
    };

    const sidebarItems = [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'students', label: 'Students', icon: Users },
        { id: 'finance', label: 'Financials', icon: DollarSign },
        { id: 'issues', label: 'Issues', icon: MessageSquare },
        { id: 'settings', label: 'Settings', icon: Settings },
    ];

    return (
        <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex">

            {/* Sidebar */}
            <aside className="w-64 bg-white border-r border-slate-200 hidden lg:flex flex-col fixed h-screen z-20">
                <div className="p-6 border-b border-slate-50">
                    <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2 tracking-tight">
                        <div className="w-6 h-6 rounded bg-blue-600" />
                        AdminPanel
                    </h2>
                </div>
                <nav className="flex-1 p-4 space-y-1">
                    {sidebarItems.map((item) => (
                        <button
                            key={item.id}
                            onClick={() => setActiveTab(item.id)}
                            className={cn(
                                "flex items-center w-full px-3 py-2.5 text-sm font-medium rounded-md transition-all",
                                activeTab === item.id
                                    ? "bg-slate-100 text-slate-900"
                                    : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
                            )}
                        >
                            <item.icon className={cn("mr-3 h-5 w-5", activeTab === item.id ? "text-slate-900" : "text-slate-400")} />
                            {item.label}
                        </button>
                    ))}
                </nav>
                <div className="p-4 border-t border-slate-50">
                    <button onClick={logout} className="w-full justify-start flex items-center px-3 py-2 text-sm text-slate-500 hover:text-red-600 transition-colors">
                        <LogOut className="mr-3 h-4 w-4" /> Logout
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 lg:ml-64 p-8 relative">
                {/* Top Bar */}
                <header className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
                        <p className="text-sm text-slate-500 mt-1">Real-time overview of your facility.</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <Button onClick={() => setIsMapModalOpen(true)} className="bg-blue-600 hover:bg-blue-700 text-white">
                            Map Seat
                        </Button>
                        <div className="h-10 w-10 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-sm">
                            AD
                        </div>
                    </div>
                </header>

                {activeTab === 'overview' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

                        {/* Live Floor Plan (Span 2) */}
                        <Card className="lg:col-span-2 border border-slate-200 shadow-sm rounded-xl overflow-hidden">
                            <CardHeader className="border-b border-slate-50 pb-4 flex flex-row items-center justify-between">
                                <div className="space-y-1">
                                    <CardTitle className="text-base font-semibold text-slate-900">Live Seat Map</CardTitle>
                                    <CardDescription>Real-time occupancy tracking</CardDescription>
                                </div>
                                <div className="flex gap-4 text-xs font-medium">
                                    <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> Available</span>
                                    <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-600"></span> Occupied</span>
                                    <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-purple-500"></span> Reserved (Empty)</span>
                                </div>
                            </CardHeader>
                            <CardContent className="p-6 bg-slate-50/50">
                                <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 gap-3">
                                    {seats.map((seat) => {
                                        // Determine status and style
                                        let statusColor = "bg-white border-slate-200 text-slate-400 hover:border-emerald-400 hover:text-emerald-600";
                                        if (seat.isReserved) {
                                            statusColor = "bg-blue-600 border-blue-700 text-white";
                                        } else if (seat.reservedFor) {
                                            statusColor = "bg-purple-100 border-purple-200 text-purple-600";
                                        }

                                        const mappedUser = users.find(u => u._id === seat.reservedFor || u._id === seat.assignedTo);

                                        return (
                                            <div
                                                key={seat._id}
                                                onClick={async () => {
                                                    if (seat.isReserved || seat.reservedFor) {
                                                        if (window.confirm(`Do you want to vacate seat ${seat.identifier}?`)) {
                                                            try {
                                                                await axios.post('/api/seats/vacate', { seatIdentifier: seat.identifier });
                                                                fetchData();
                                                            } catch (error) {
                                                                alert('Failed to vacate seat');
                                                            }
                                                        }
                                                    } else {
                                                        setSelectedSeat(seat.identifier);
                                                        setIsMapModalOpen(true);
                                                    }
                                                }}
                                                className={cn(
                                                    "aspect-square rounded-md flex flex-col items-center justify-center text-[10px] font-bold border transition-all cursor-pointer hover:shadow-md relative group",
                                                    statusColor
                                                )}
                                            >
                                                {seat.identifier}
                                                {/* Hover Tooltip */}
                                                {(seat.isReserved || seat.reservedFor) && (
                                                    <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-2 py-1 rounded text-[10px] whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                                                        {mappedUser ? mappedUser.name : 'Unknown'}
                                                        {seat.isReserved ? ' (Occupied)' : ' (Reserved)'}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Right Column Stack */}
                        <div className="space-y-6">
                            {/* Financial Card */}
                            <Card className="border border-slate-200 shadow-sm rounded-xl">
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-medium text-slate-500 uppercase tracking-wider">Revenue (Month)</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex items-end justify-between">
                                        <div className="text-3xl font-bold text-slate-900">₹{stats.revenue.toLocaleString()}</div>
                                        <span className="bg-green-100 text-green-700 px-2 py-1 rounded-full text-xs font-bold flex items-center">
                                            +12.5% <TrendingUp className="h-3 w-3 ml-1" />
                                        </span>
                                    </div>
                                    <div className="mt-4 h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                                        <div className="h-full bg-slate-900 w-[70%]" />
                                    </div>
                                    <p className="text-xs text-slate-400 mt-2">Target: ₹2.0L</p>
                                </CardContent>
                            </Card>

                            {/* Recent Activity Feed */}
                            <Card className="flex-1 border border-slate-200 shadow-sm rounded-xl">
                                <CardHeader className="pb-3 border-b border-slate-50">
                                    <CardTitle className="text-base font-semibold text-slate-900">Live Feed</CardTitle>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <div className="max-h-[300px] overflow-y-auto p-4 text-sm text-slate-500 text-center">
                                        Feed integration coming soon...
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Student List Table (Full Width) */}
                        <div className="lg:col-span-3">
                            <Card className="border border-slate-200 shadow-sm rounded-xl">
                                <CardHeader className="border-b border-slate-50 flex flex-row items-center justify-between">
                                    <CardTitle className="text-base font-semibold text-slate-900">Urgent Renewals</CardTitle>
                                    <div className="flex gap-2">
                                        {/* Search Input */}
                                        <div className="relative">
                                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                                            <input
                                                type="text"
                                                placeholder="Search name or phone..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                                className="h-9 w-64 rounded-md border border-slate-200 bg-white pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            />
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <table className="w-full text-sm text-left">
                                        <thead className="bg-slate-50 text-slate-500 uppercase text-xs font-semibold">
                                            <tr>
                                                <th className="p-4">Student</th>
                                                <th className="p-4">Phone</th>
                                                <th className="p-4">Seat</th>
                                                <th className="p-4">Reg. Date</th>
                                                <th className="p-4">Renewal Due</th>
                                                <th className="p-4 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50">
                                            {/* Filter only Critical students for this widget */}
                                            {filteredUsers.filter(u => isCritical(u)).slice(0, 10).map((user) => (
                                                <tr key={user._id} className="hover:bg-slate-50/80 transition-colors">
                                                    <td className="p-4 font-medium text-slate-900">{user.name}</td>
                                                    <td className="p-4">{user.phone}</td>
                                                    <td className="p-4 text-slate-600">{user.permanentSeat || '-'}</td>
                                                    <td className="p-4 text-slate-500">
                                                        {user.registrationDate ? new Date(user.registrationDate).toLocaleDateString() : '-'}
                                                    </td>
                                                    <td className="p-4 text-slate-500">
                                                        <span className={cn(
                                                            "font-medium",
                                                            user.renewalDate && new Date(user.renewalDate) < new Date() ? "text-red-600" : "text-emerald-600"
                                                        )}>
                                                            {user.renewalDate ? new Date(user.renewalDate).toLocaleDateString() : 'Active'}
                                                        </span>
                                                    </td>
                                                    <td className="p-4 text-right flex justify-end gap-2">
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            className="h-8 text-emerald-600 border-emerald-200 hover:bg-emerald-50"
                                                            onClick={() => handleRenewClick(user)}
                                                        >
                                                            Renew
                                                        </Button>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-slate-900">
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                )}

                {/* Financials Tab Content */}
                {activeTab === 'finance' && (
                    <div className="space-y-6 animate-in fade-in duration-300">
                        <div className="flex justify-between items-center">
                            <div>
                                <h1 className="text-2xl font-bold text-slate-900">Financials</h1>
                                <p className="text-sm text-slate-500">Manage pricing and view revenue.</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <Card className="border border-slate-200 shadow-sm rounded-xl">
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-medium text-slate-500 uppercase tracking-wider">Total Revenue</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex items-end justify-between">
                                        <div className="text-3xl font-bold text-slate-900">₹{stats.revenue.toLocaleString()}</div>
                                        <span className="bg-green-100 text-green-700 px-2 py-1 rounded-full text-xs font-bold flex items-center">
                                            +12.5% <TrendingUp className="h-3 w-3 ml-1" />
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-400 mt-2">Calculated based on active student plans</p>
                                </CardContent>
                            </Card>

                            <Card className="border border-slate-200 shadow-sm rounded-xl">
                                <CardHeader className="pb-4">
                                    <CardTitle className="text-base font-semibold text-slate-900">Plan Pricing Configuration</CardTitle>
                                    <CardDescription>Set the monthly fee for each plan type.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <form onSubmit={handleUpdatePricing} className="space-y-4">
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <label className="text-sm font-medium text-slate-700">Reserved</label>
                                                <div className="relative">
                                                    <span className="absolute left-3 top-2.5 text-slate-500">₹</span>
                                                    <input
                                                        type="number"
                                                        value={pricing['Reserved']}
                                                        onChange={(e) => setPricing({ ...pricing, 'Reserved': e.target.value })}
                                                        className="flex h-10 w-full rounded-md border border-slate-300 bg-white pl-7 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                    />
                                                </div>
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-sm font-medium text-slate-700">Unreserved</label>
                                                <div className="relative">
                                                    <span className="absolute left-3 top-2.5 text-slate-500">₹</span>
                                                    <input
                                                        type="number"
                                                        value={pricing['Unreserved']}
                                                        onChange={(e) => setPricing({ ...pricing, 'Unreserved': e.target.value })}
                                                        className="flex h-10 w-full rounded-md border border-slate-300 bg-white pl-7 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                    />
                                                </div>
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-sm font-medium text-slate-700">6 Hours</label>
                                                <div className="relative">
                                                    <span className="absolute left-3 top-2.5 text-slate-500">₹</span>
                                                    <input
                                                        type="number"
                                                        value={pricing['6 Hours']}
                                                        onChange={(e) => setPricing({ ...pricing, '6 Hours': e.target.value })}
                                                        className="flex h-10 w-full rounded-md border border-slate-300 bg-white pl-7 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                        <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white">
                                            Save Pricing
                                        </Button>
                                    </form>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                )}

                {/* Students Tab Content */}
                {activeTab === 'students' && (
                    <div className="space-y-6 animate-in fade-in duration-300">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                            <div>
                                <h1 className="text-2xl font-bold text-slate-900">Student Management</h1>
                                <p className="text-sm text-slate-500">Manage your registered students.</p>
                            </div>
                            <div className="flex gap-3 w-full sm:w-auto">
                                <Button onClick={() => setIsAddStudentModalOpen(true)} className="bg-blue-600 hover:bg-blue-700 text-white flex-1 sm:flex-none">
                                    <Users className="mr-2 h-4 w-4" /> Add Student
                                </Button>
                            </div>
                        </div>

                        {/* Filters Row */}
                        <div className="flex flex-col sm:flex-row gap-4">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="Search by name or phone..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full h-10 rounded-md border border-slate-200 bg-white pl-10 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                            <select
                                value={filterPlan}
                                onChange={(e) => setFilterPlan(e.target.value)}
                                className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[150px]"
                            >
                                <option value="All">All Plans</option>
                                <option value="Reserved">Reserved</option>
                                <option value="Unreserved">Unreserved</option>
                                <option value="6 Hours">6 Hours</option>
                            </select>
                        </div>

                        <Card className="border border-slate-200 shadow-sm rounded-xl">
                            <CardContent className="p-0">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-slate-50 text-slate-500 uppercase text-xs font-semibold">
                                        <tr>
                                            <th className="p-4">Student</th>
                                            <th className="p-4">Plan</th>
                                            <th className="p-4">Seat</th>
                                            <th className="p-4">Reg. Date</th>
                                            <th className="p-4">Renewal Due</th>
                                            <th className="p-4 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50">
                                        {filteredUsers.map((user) => (
                                            <tr key={user._id} className="hover:bg-slate-50/80 transition-colors">
                                                <td className="p-4">
                                                    <div className="font-medium text-slate-900">{user.name}</div>
                                                    <div className="text-xs text-slate-500">{user.phone}</div>
                                                </td>
                                                <td className="p-4">
                                                    <span className={cn(
                                                        "px-2 py-1 rounded-full text-xs font-bold",
                                                        user.planType === 'Reserved' ? "bg-purple-100 text-purple-700" :
                                                            user.planType === '6 Hours' ? "bg-orange-100 text-orange-700" :
                                                                "bg-slate-100 text-slate-700"
                                                    )}>
                                                        {user.planType || 'Unreserved'}
                                                    </span>
                                                </td>
                                                <td className="p-4 text-slate-600">{user.permanentSeat || '-'}</td>
                                                <td className="p-4 text-slate-500">
                                                    {user.registrationDate ? new Date(user.registrationDate).toLocaleDateString() : '-'}
                                                </td>
                                                <td className="p-4 text-slate-500">
                                                    <span className={cn(
                                                        "font-medium",
                                                        user.renewalDate && new Date(user.renewalDate) < new Date() ? "text-red-600" : "text-emerald-600"
                                                    )}>
                                                        {user.renewalDate ? new Date(user.renewalDate).toLocaleDateString() : 'Active'}
                                                    </span>
                                                </td>
                                                <td className="p-4 text-right flex justify-end gap-2">
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="h-8 text-emerald-600 border-emerald-200 hover:bg-emerald-50"
                                                        onClick={() => handleRenewClick(user)}
                                                    >
                                                        Pay/Renew
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-red-400 hover:text-red-600 hover:bg-red-50"
                                                        onClick={async () => {
                                                            if (window.confirm(`Are you sure you want to remove ${user.name}? This action cannot be undone.`)) {
                                                                try {
                                                                    await axios.delete(`/api/auth/users/${user._id}`);
                                                                    fetchData();
                                                                    alert('Student removed successfully');
                                                                } catch (err) {
                                                                    console.error(err);
                                                                    alert('Failed to remove student');
                                                                }
                                                            }
                                                        }}
                                                    >
                                                        <LogOut className="h-4 w-4" />
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </CardContent>
                        </Card>
                    </div>
                )}

                {/* Add Student Modal */}
                {isAddStudentModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
                        <div className="bg-white rounded-xl shadow-lg w-full max-w-md p-6 m-4 animate-in fade-in zoom-in-95 duration-200">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-lg font-bold text-slate-900">Add New Student</h3>
                                <button onClick={() => setIsAddStudentModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                    <span className="sr-only">Close</span>
                                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                            <form onSubmit={handleAddStudent} className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-slate-700">Full Name</label>
                                    <input
                                        name="name"
                                        type="text"
                                        placeholder="e.g. John Doe"
                                        className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-slate-700">Phone Number</label>
                                    <input
                                        name="phone"
                                        type="tel"
                                        placeholder="e.g. 9876543210"
                                        className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-slate-700">Plan Type</label>
                                    <select
                                        name="planType"
                                        className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        required
                                    >
                                        <option value="Unreserved">Unreserved</option>
                                        <option value="Reserved">Reserved</option>
                                        <option value="6 Hours">6 Hours</option>
                                    </select>
                                </div>
                                <div className="pt-2 flex justify-end gap-3">
                                    <Button type="button" variant="outline" onClick={() => setIsAddStudentModalOpen(false)}>Cancel</Button>
                                    <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white">
                                        Add Student
                                    </Button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* Map Seat Modal */}
                {isMapModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
                        <div className="bg-white rounded-xl shadow-lg w-full max-w-md p-6 m-4 animate-in fade-in zoom-in-95 duration-200">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-lg font-bold text-slate-900">Map Permanent Seat</h3>
                                <button onClick={() => setIsMapModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                    <span className="sr-only">Close</span>
                                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                            <form onSubmit={handleMapSeat} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Select Student</label>
                                    <select
                                        className="w-full rounded-md border border-slate-300 py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        value={selectedUser}
                                        onChange={(e) => setSelectedUser(e.target.value)}
                                        required
                                    >
                                        <option value="">Choose a student...</option>
                                        {users.map(u => (
                                            <option key={u._id} value={u._id}>{u.name} ({u.phone})</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Select Seat</label>
                                    <select
                                        className="w-full rounded-md border border-slate-300 py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        value={selectedSeat}
                                        onChange={(e) => setSelectedSeat(e.target.value)}
                                        required
                                    >
                                        <option value="">Choose a seat...</option>
                                        {seats.map(s => (
                                            <option key={s._id} value={s.identifier}>
                                                {s.identifier} {s.reservedFor ? '(Reserved)' : ''}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="pt-4 flex justify-end gap-3">
                                    <Button type="button" variant="outline" onClick={() => setIsMapModalOpen(false)}>Cancel</Button>
                                    <Button type="submit" disabled={isLoading} className="bg-blue-600 hover:bg-blue-700 text-white">
                                        {isLoading ? 'Mapping...' : 'Map Seat'}
                                    </Button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* Settings Tab Content */}
                {activeTab === 'settings' && (
                    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-300">
                        <Card className="border border-slate-200 shadow-sm rounded-xl">
                            <CardHeader>
                                <CardTitle className="text-lg font-semibold text-slate-900">General Settings</CardTitle>
                                <CardDescription>Manage your library configuration.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div
                                    onClick={() => setUserIsWiFIModalOpen(true)}
                                    className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-100 transition-colors"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-blue-100 text-blue-600 rounded-md">
                                            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" />
                                            </svg>
                                        </div>
                                        <div>
                                            <h4 className="font-semibold text-slate-900">WiFi Configuration</h4>
                                            <p className="text-xs text-slate-500">Manage SSID and Password</p>
                                        </div>
                                    </div>
                                    <svg className="h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                    </svg>
                                </div>
                                {/* Placeholder for other settings */}
                                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200 opacity-50 cursor-not-allowed">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-slate-200 text-slate-500 rounded-md">
                                            <Settings className="h-5 w-5" />
                                        </div>
                                        <div>
                                            <h4 className="font-semibold text-slate-900">General Preferences</h4>
                                            <p className="text-xs text-slate-500">System customization (Coming Soon)</p>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}

                {/* WiFi Config Modal */}
                {userIsWiFiModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
                        <div className="bg-white rounded-xl shadow-lg w-full max-w-lg p-6 m-4 animate-in fade-in zoom-in-95 duration-200">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-lg font-bold text-slate-900">WiFi Configuration</h3>
                                <button onClick={() => setUserIsWiFIModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                    <span className="sr-only">Close</span>
                                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>

                            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
                                {/* List existing networks */}
                                {Array.isArray(wifiConfig) && wifiConfig.map((wifi, index) => (
                                    <div key={index} className="p-3 bg-slate-50 rounded-lg border border-slate-200 relative group">
                                        <button
                                            onClick={() => {
                                                const newConfig = wifiConfig.filter((_, i) => i !== index);
                                                setWifiConfig(newConfig.length ? newConfig : []);
                                            }}
                                            className="absolute top-2 right-2 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                        </button>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div>
                                                <label className="text-xs font-medium text-slate-500">SSID</label>
                                                <input
                                                    type="text"
                                                    value={wifi.ssid}
                                                    onChange={(e) => {
                                                        const newConfig = [...wifiConfig];
                                                        newConfig[index].ssid = e.target.value;
                                                        setWifiConfig(newConfig);
                                                    }}
                                                    className="w-full text-sm bg-white border border-slate-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
                                                />
                                            </div>
                                            <div>
                                                <label className="text-xs font-medium text-slate-500">Password</label>
                                                <input
                                                    type="text"
                                                    value={wifi.password}
                                                    onChange={(e) => {
                                                        const newConfig = [...wifiConfig];
                                                        newConfig[index].password = e.target.value;
                                                        setWifiConfig(newConfig);
                                                    }}
                                                    className="w-full text-sm bg-white border border-slate-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ))}

                                <Button
                                    onClick={() => setWifiConfig([...(wifiConfig || []), { ssid: '', password: '' }])}
                                    variant="outline"
                                    className="w-full border-dashed border-2 text-slate-500 hover:text-blue-600 hover:border-blue-200"
                                >
                                    + Add Another Network
                                </Button>
                            </div>

                            <div className="pt-6 flex justify-end gap-3 border-t border-slate-50 mt-4">
                                <Button type="button" variant="outline" onClick={() => setUserIsWiFIModalOpen(false)}>Cancel</Button>
                                <Button
                                    onClick={async () => {
                                        try {
                                            // Validate
                                            const validConfig = wifiConfig.filter(w => w.ssid && w.password);
                                            await axios.put('/api/config/wifi', validConfig);
                                            alert('WiFi settings updated successfully!');
                                            setUserIsWiFIModalOpen(false);
                                            fetchData(); // Refresh to ensure sync
                                        } catch (err) {
                                            console.error(err);
                                            alert('Failed to update settings');
                                        }
                                    }}
                                    className="bg-blue-600 hover:bg-blue-700 text-white"
                                >
                                    Save Changes
                                </Button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Renewal Modal */}
                {isRenewModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
                        <div className="bg-white rounded-xl shadow-lg w-full max-w-md p-6 m-4 animate-in fade-in zoom-in-95 duration-200">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-lg font-bold text-slate-900">Renew Subscription</h3>
                                <button onClick={() => setIsRenewModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                    <span className="sr-only">Close</span>
                                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                            <form onSubmit={submitRenewal} className="space-y-4">
                                <div className="p-3 bg-blue-50 text-blue-800 rounded-md text-sm mb-4">
                                    Renewing for <strong>{renewalData.name}</strong>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-slate-700">Amount Received (₹)</label>
                                    <div className="relative">
                                        <span className="absolute left-3 top-2.5 text-slate-500">₹</span>
                                        <input
                                            type="number"
                                            value={renewalData.amount}
                                            onChange={(e) => setRenewalData({ ...renewalData, amount: e.target.value })}
                                            className="flex h-10 w-full rounded-md border border-slate-300 bg-white pl-7 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-slate-700">Duration (Months)</label>
                                    <select
                                        value={renewalData.duration}
                                        onChange={(e) => setRenewalData({ ...renewalData, duration: e.target.value })}
                                        className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="1">1 Month</option>
                                        <option value="3">3 Months</option>
                                        <option value="6">6 Months</option>
                                        <option value="12">1 Year</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-slate-700">Payment Method</label>
                                    <select
                                        value={renewalData.paymentMethod}
                                        onChange={(e) => setRenewalData({ ...renewalData, paymentMethod: e.target.value })}
                                        className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="Cash">Cash</option>
                                        <option value="Online">Online</option>
                                    </select>
                                </div>
                                <div className="pt-2 flex justify-end gap-3">
                                    <Button type="button" variant="outline" onClick={() => setIsRenewModalOpen(false)}>Cancel</Button>
                                    <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white">
                                        Confirm Renewal
                                    </Button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

export default OwnerDashboard;
