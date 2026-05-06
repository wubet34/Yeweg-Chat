import { MessageSquare } from 'lucide-react';

export default function LoadingScreen({ dark }) {
    return (
        <div className={dark ? 'dark' : ''}>
            <div className="fixed inset-0 bg-app flex flex-col items-center justify-center z-[100]">
                <div className="flex flex-col items-center gap-5">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-2xl shadow-blue-500/30">
                        <MessageSquare className="w-8 h-8 text-white" />
                    </div>
                    <div className="flex flex-col items-center gap-3">
                        <h1 className="text-lg font-bold text-slate-900 dark:text-white">ChatApp</h1>
                        <div className="flex items-center gap-1.5">
                            <div className="w-1.5 h-1.5 rounded-full bg-blue-500 typing-dot" />
                            <div className="w-1.5 h-1.5 rounded-full bg-blue-500 typing-dot" />
                            <div className="w-1.5 h-1.5 rounded-full bg-blue-500 typing-dot" />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
