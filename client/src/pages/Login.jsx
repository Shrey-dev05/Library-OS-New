import { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from '@/components/ui/label';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen } from 'lucide-react';

const Login = () => {
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState('student'); // 'student' or 'owner'
    const { login } = useContext(AuthContext);
    const navigate = useNavigate();
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const user = await login(phone, password);
            // Artificial delay for smooth feel
            setTimeout(() => {
                if (user.role === 'owner') {
                    navigate('/owner');
                } else {
                    navigate('/dashboard');
                }
            }, 800);
        } catch (err) {
            setError(err.response?.data?.message || 'Invalid credentials');
            setIsLoading(false);
        }
    };

    return (
        <div className="flex h-screen w-full overflow-hidden bg-white">
            {/* Left Side (Visual - Desktop Only) */}
            <motion.div
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="hidden lg:flex w-1/2 flex-col justify-between p-12 bg-gradient-to-br from-blue-600 to-indigo-800 text-white relative"
            >
                <div className="z-10">
                    <div className="flex items-center gap-2 mb-8">
                        <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm">
                            <BookOpen className="h-6 w-6 text-white" />
                        </div>
                        <span className="font-bold text-xl tracking-tight">LibraryOS</span>
                    </div>
                </div>

                <div className="z-10 max-w-lg">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 }}
                        className="mb-8"
                    >
                        <h1 className="text-5xl font-bold leading-tight mb-6">
                            Focus is the new <br /> superpower.
                        </h1>
                        <p className="text-xl text-blue-100 font-light leading-relaxed">
                            "Success is the sum of small efforts, repeated day in and day out."
                        </p>
                    </motion.div>

                    {/* Mock Stats Card */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.6 }}
                        className="bg-white/10 backdrop-blur-md border border-white/20 p-6 rounded-2xl w-full max-w-sm"
                    >
                        <div className="flex justify-between items-end mb-4">
                            <div>
                                <p className="text-sm text-blue-200">Weekly Focus</p>
                                <p className="text-3xl font-bold">32.5 hrs</p>
                            </div>
                            <span className="bg-green-400/20 text-green-300 text-xs font-bold px-2 py-1 rounded-full">+12%</span>
                        </div>
                        <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-400 w-3/4 rounded-full" />
                        </div>
                    </motion.div>
                </div>

                <div className="z-10 text-sm text-blue-200">
                    © 2026 Smart Library Inc.
                </div>

                {/* Decorative Pattern */}
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay"></div>
            </motion.div>

            {/* Right Side (Form) */}
            <div className="w-full lg:w-1/2 flex flex-col justify-center items-center p-8 lg:p-24 bg-white relative">
                <div className="w-full max-w-sm space-y-8">
                    <div className="text-center lg:text-left">
                        <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Welcome back</h2>
                        <p className="text-slate-500 mt-2">Enter your credentials to access your workspace.</p>
                    </div>

                    {/* Role Switcher */}
                    <div className="bg-slate-100/50 p-1 rounded-lg flex">
                        <button
                            className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${role === 'student' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
                            onClick={() => {
                                setRole('student');
                                setPhone('');
                                setPassword('');
                            }}
                        >
                            Student Login
                        </button>
                        <button
                            className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${role === 'owner' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
                            onClick={() => {
                                setRole('owner');
                                setPhone('');
                                setPassword('');
                            }}
                        >
                            Owner Login
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-2">
                            <Label htmlFor="identifier">
                                {role === 'student' ? 'Full Name' : 'Phone Number'}
                            </Label>
                            <Input
                                id="identifier"
                                type="text"
                                placeholder={role === 'student' ? "e.g. John Doe" : "e.g. 9876543210"}
                                value={phone} // Reworking 'phone' state to be generic identifier
                                onChange={(e) => setPhone(e.target.value)}
                                required
                                className="h-11 bg-slate-50 border-slate-200 focus:bg-white focus:ring-2 focus:ring-blue-100 transition-all font-medium"
                            />
                        </div>
                        <div className="space-y-2">
                            <div className="flex justify-between items-center">
                                <Label htmlFor="password">Password</Label>
                                <Link to="#" className="text-sm font-medium text-blue-600 hover:text-blue-500">Forgot password?</Link>
                            </div>
                            <Input
                                id="password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                className="h-11 bg-slate-50 border-slate-200 focus:bg-white focus:ring-2 focus:ring-blue-100 transition-all"
                            />
                        </div>

                        {error && (
                            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="p-3 rounded-lg bg-red-50 text-red-600 text-sm border border-red-100 text-center">
                                {error}
                            </motion.div>
                        )}

                        <Button
                            type="submit"
                            className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-sm hover:shadow-md transition-all active:scale-[0.98]"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <span className="flex items-center gap-2">
                                    <span className="h-4 w-4 border-2 border-white/20 border-t-white rounded-full animate-spin" /> Authenticating...
                                </span>
                            ) : (
                                <span className="flex items-center gap-2">Sign in <ArrowRight className="h-4 w-4" /></span>
                            )}
                        </Button>
                    </form>

                    <p className="text-center text-sm text-slate-500">
                        Don't have an account? <Link to="/register" className="font-semibold text-blue-600 hover:text-blue-500 transition-colors">Create account</Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Login;
