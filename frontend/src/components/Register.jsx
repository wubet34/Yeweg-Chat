import { useState } from 'react';
import axios from 'axios';
import { UserPlus, Sun, Moon, MessageSquare } from 'lucide-react';

export default function Register({ onRegister, onSwitchToLogin, dark, onToggleDark }) {
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(''); setLoading(true);
        try {
            const res = await axios.post('/auth/register', { username, email, password });
            onRegister(res.data.token, res.data.user);
        } catch (err) {
            setError(err.response?.data?.error || 'Registration failed');
        } finally { setLoading(false); }
    };

    const inputCls = "w-full px-4 py-3 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/8 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition";

    return (
        <div className={dark ? 'dark' : ''}>
            <div className="min-h-screen bg-auth flex items-center justify-center p-4 relative">
                <button onClick={onToggleDark} className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center rounded-xl bg-white dark:bg-white/5 shadow border border-slate-200 dark:border-white/8 transition">
                    {dark ? <Sun className="w-4 h-4 text-slate-400" /> : <Moon className="w-4 h-4 text-slate-500" />}
                </button>

                <div className="w-full max-w-sm">
                    <div className="text-center mb-8">
                        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-xl shadow-blue-500/30">
                            <MessageSquare className="w-8 h-8 text-white" />
                        </div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Create account</h1>
                        <p className="text-slate-400 text-sm mt-1">Join ChatApp today</p>
                    </div>

                    <div className="bg-surface rounded-2xl p-6 shadow-xl border border-slate-100 dark:border-white/6">
                        {error && (
                            <div className="mb-4 px-4 py-3 bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 rounded-xl text-red-500 text-sm">{error}</div>
                        )}
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="text-slate-500 dark:text-slate-400 text-xs font-semibold block mb-1.5 uppercase tracking-wider">Username</label>
                                <input type="text" value={username} onChange={e => setUsername(e.target.value)} className={inputCls} placeholder="Choose a username" required />
                            </div>
                            <div>
                                <label className="text-slate-500 dark:text-slate-400 text-xs font-semibold block mb-1.5 uppercase tracking-wider">Email</label>
                                <input type="email" value={email} onChange={e => setEmail(e.target.value)} className={inputCls} placeholder="you@example.com" required />
                            </div>
                            <div>
                                <label className="text-slate-500 dark:text-slate-400 text-xs font-semibold block mb-1.5 uppercase tracking-wider">Password</label>
                                <input type="password" value={password} onChange={e => setPassword(e.target.value)} className={inputCls} placeholder="Min. 6 characters" required minLength={6} />
                            </div>
                            <button type="submit" disabled={loading} className="w-full py-3 rounded-xl accent-btn font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50 shadow-md shadow-blue-500/20 mt-2">
                                {loading
                                    ? <svg className="spinner w-4 h-4" viewBox="0 0 24 24" fill="none"><circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" /><path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z" /></svg>
                                    : <><UserPlus className="w-4 h-4" /> Create account</>
                                }
                            </button>
                        </form>
                        <p className="text-center text-slate-400 text-sm mt-5">
                            Have an account?{' '}
                            <button onClick={onSwitchToLogin} className="text-blue-500 font-semibold hover:text-blue-400 transition">Sign in</button>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
