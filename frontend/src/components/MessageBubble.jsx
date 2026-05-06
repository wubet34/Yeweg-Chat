import { Check, CheckCheck } from 'lucide-react';
import { Avatar } from '../utils/avatar.jsx';

export default function MessageBubble({ msg, currentUser, prevMsg }) {
    const isOwn = msg.user_id === currentUser?.id;
    const isSeen = isOwn && (msg.seen_count ?? 0) >= 1;
    const time = new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Group consecutive messages from same sender
    const sameAsPrev = prevMsg && prevMsg.user_id === msg.user_id
        && (new Date(msg.created_at) - new Date(prevMsg.created_at)) < 5 * 60 * 1000;

    return (
        <div className={`flex items-end gap-1.5 sm:gap-2 ${isOwn ? 'justify-end' : 'justify-start'} ${sameAsPrev ? 'mt-0.5' : 'mt-2 sm:mt-3'}`}>

            {/* Other avatar – only show for first in group */}
            {!isOwn && (
                <div className="flex-shrink-0 mb-1">
                    {!sameAsPrev
                        ? <Avatar name={msg.username} size={7} />
                        : <div className="w-7 h-7 sm:w-8 sm:h-8" />
                    }
                </div>
            )}

            <div className={`flex flex-col max-w-[75%] sm:max-w-[68%] ${isOwn ? 'items-end' : 'items-start'}`}>
                {/* Sender name */}
                {!isOwn && !sameAsPrev && (
                    <span className="text-[10px] sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-0.5 sm:mb-1 ml-1">
                        {msg.username}
                    </span>
                )}

                {/* Bubble */}
                <div className={`relative px-3 sm:px-4 py-2 sm:py-2.5 shadow-sm ${isOwn
                    ? 'bubble-own rounded-xl sm:rounded-2xl rounded-br-md'
                    : 'bubble-other rounded-xl sm:rounded-2xl rounded-bl-md border border-slate-100 dark:border-white/6'
                    }`}>
                    <p className="text-xs sm:text-sm leading-relaxed break-words whitespace-pre-wrap">{msg.content}</p>

                    {/* Time + receipt */}
                    <div className={`flex items-center gap-0.5 sm:gap-1 mt-0.5 sm:mt-1 ${isOwn ? 'justify-end' : 'justify-start'}`}>
                        <span className={`text-[9px] sm:text-[10px] font-medium ${isOwn ? 'text-blue-100' : 'text-slate-400'}`}>
                            {time}
                        </span>
                        {isOwn && (
                            isSeen
                                ? <CheckCheck className="w-3 sm:w-3.5 h-3 sm:h-3.5 text-blue-200" />
                                : <Check className="w-3 sm:w-3.5 h-3 sm:h-3.5 text-blue-200/60" />
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
