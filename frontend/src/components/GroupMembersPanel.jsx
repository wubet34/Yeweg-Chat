import { useState, useEffect } from 'react';
import { X, Clock, Users, UserPlus } from 'lucide-react';
import { Avatar } from '../utils/avatar';
import axios from '../api/axios';

export default function GroupMembersPanel({ conversation, onClose, addMemberToGroup, onAddMemberClick }) {
    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!conversation) return;

        // Get member details from participants array
        const fetchMemberStatus = async () => {
            setLoading(true);
            try {
                // Get all users' online status
                const res = await axios.get('/auth/contacts');
                const contactMap = new Map(res.data.map(c => [c.id, c]));

                // Map participants with their status
                const membersWithStatus = (conversation.participants || []).map(p => {
                    const contact = contactMap.get(p.id);
                    return {
                        ...p,
                        is_online: contact?.is_online ?? false,
                        last_seen: contact?.last_seen ?? null,
                    };
                }).sort((a, b) => {
                    // Online first, then by last_seen
                    if (a.is_online && !b.is_online) return -1;
                    if (!a.is_online && b.is_online) return 1;
                    return new Date(b.last_seen || 0) - new Date(a.last_seen || 0);
                });

                setMembers(membersWithStatus);
            } catch (err) {
                console.error('Failed to fetch member status', err);
                setMembers(conversation.participants || []);
            } finally {
                setLoading(false);
            }
        };

        fetchMemberStatus();
    }, [conversation]);

    const formatLastSeen = (member) => {
        if (member.is_online) return 'Online';
        if (!member.last_seen) return 'Offline';
        const date = new Date(member.last_seen);
        const now = new Date();
        const diff = now - date;
        if (diff < 60000) return 'Just now';
        if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
        if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
        return date.toLocaleDateString();
    };

    return (
        <div className="w-64 sm:w-72 bg-surface border-l border-slate-100 dark:border-white/6 flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex-shrink-0 flex items-center justify-between p-3 sm:p-4 border-b border-slate-100 dark:border-white/6">
                <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-slate-400" />
                    <span className="text-slate-900 dark:text-white font-semibold text-sm">
                        {members.length} Members
                    </span>
                </div>
                <button
                    onClick={onClose}
                    className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-white/6 transition"
                >
                    <X className="w-4 h-4 text-slate-400" />
                </button>
            </div>

            {/* Add member button */}
            <div className="p-2 sm:p-3 border-b border-slate-100 dark:border-white/6">
                <button
                    onClick={onAddMemberClick}
                    className="w-full flex items-center justify-center gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg sm:rounded-xl bg-blue-500/10 text-blue-500 font-medium text-xs sm:text-sm hover:bg-blue-500/20 transition"
                >
                    <UserPlus className="w-4 h-4" />
                    Add Member
                </button>
            </div>

            {/* Member list */}
            <div className="flex-1 overflow-y-auto scroll-thin p-1.5 sm:p-2">
                {loading ? (
                    <div className="flex items-center justify-center py-8">
                        <svg className="spinner w-5 h-5 text-slate-400" viewBox="0 0 24 24" fill="none">
                            <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                            <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z" />
                        </svg>
                    </div>
                ) : (
                    <div className="space-y-0.5 sm:space-y-1">
                        {members.map(member => (
                            <div
                                key={member.id}
                                className="flex items-center gap-2 sm:gap-3 p-2 sm:p-2.5 rounded-lg sm:rounded-xl hover:bg-slate-50 dark:hover:bg-white/4 transition"
                            >
                                <div className="relative flex-shrink-0">
                                    <Avatar name={member.username} size={8} />
                                    {member.is_online && (
                                        <span className="absolute -bottom-0.5 -right-0.5 w-2 sm:w-2.5 h-2 sm:h-2.5 bg-emerald-500 rounded-full border-2 border-white dark:border-[#111827] pulse-dot" />
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-slate-900 dark:text-white text-xs sm:text-sm font-medium truncate">
                                        {member.username}
                                    </p>
                                    <p className={`text-[10px] sm:text-xs flex items-center gap-1 ${member.is_online ? 'text-emerald-500' : 'text-slate-400'}`}>
                                        {member.is_online ? (
                                            <>
                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 pulse-dot" />
                                                Online
                                            </>
                                        ) : (
                                            <>
                                                <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                                                {formatLastSeen(member)}
                                            </>
                                        )}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
