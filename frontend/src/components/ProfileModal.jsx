import { X, Mail, Calendar, AtSign, Shield } from 'lucide-react';
import { Avatar, avatarColor } from '../utils/avatar.jsx';

export default function ProfileModal({ user, onClose }) {
    const joinDate = user?.created_at
        ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
        : '—';

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center z-50 p-0 sm:p-4" onClick={onClose}>
            <div
                className="bg-surface w-full sm:max-w-sm sm:rounded-3xl rounded-t-3xl overflow-hidden shadow-2xl border border-slate-100 dark:border-white/6"
                onClick={e => e.stopPropagation()}
            >
                {/* Cover */}
                <div className="relative h-32" style={{ background: `linear-gradient(135deg, ${avatarColor(user?.username)}cc, ${avatarColor(user?.username)}44)` }}>
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/20" />
                    <button onClick={onClose} className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/30 hover:bg-black/50 flex items-center justify-center transition backdrop-blur-sm">
                        <X className="w-4 h-4 text-white" />
                    </button>
                </div>

                {/* Avatar */}
                <div className="relative px-5 pb-5">
                    <div className="flex items-end justify-between -mt-9 mb-4">
                        <div className="relative">
                            <div className="ring-4 ring-white dark:ring-[#111827] rounded-full">
                                <Avatar name={user?.username} size={16} />
                            </div>
                            <span className="absolute bottom-1 right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-white dark:border-[#111827]" />
                        </div>
                        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/20">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 pulse-dot" />
                            <span className="text-emerald-600 dark:text-emerald-400 text-xs font-medium">Online</span>
                        </div>
                    </div>

                    <h2 className="text-slate-900 dark:text-white text-xl font-bold">{user?.username}</h2>
                    <p className="text-slate-400 text-sm mt-0.5 mb-5">ChatApp member</p>

                    <div className="space-y-3">
                        {user?.email && (
                            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-white/4">
                                <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center flex-shrink-0">
                                    <Mail className="w-4 h-4 text-blue-500" />
                                </div>
                                <div>
                                    <p className="text-slate-900 dark:text-white text-sm font-medium">{user.email}</p>
                                    <p className="text-slate-400 text-xs">Email address</p>
                                </div>
                            </div>
                        )}
                        <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-white/4">
                            <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-500/10 flex items-center justify-center flex-shrink-0">
                                <AtSign className="w-4 h-4 text-purple-500" />
                            </div>
                            <div>
                                <p className="text-slate-900 dark:text-white text-sm font-medium">@{user?.username}</p>
                                <p className="text-slate-400 text-xs">Username</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-white/4">
                            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
                                <Calendar className="w-4 h-4 text-emerald-500" />
                            </div>
                            <div>
                                <p className="text-slate-900 dark:text-white text-sm font-medium">{joinDate}</p>
                                <p className="text-slate-400 text-xs">Member since</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
