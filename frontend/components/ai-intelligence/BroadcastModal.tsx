'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Radio, Send, Users, MessageSquare, Mail, Phone, Wifi, X, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BroadcastModalProps {
    isOpen: boolean;
    onClose: () => void;
    defaultMessage?: string;
    alertLevel: string;
    safeRouteLink?: string; // Optional Google Maps link
}

export function BroadcastModal({ isOpen, onClose, defaultMessage, alertLevel, safeRouteLink }: BroadcastModalProps) {
    const [message, setMessage] = useState(defaultMessage || '');
    const [audience, setAudience] = useState('all');
    const [channels, setChannels] = useState<string[]>(['sms', 'whatsapp']);
    const [includeRoute, setIncludeRoute] = useState(true);
    const [status, setStatus] = useState<'idle' | 'sending' | 'success'>('idle');
    const [logs, setLogs] = useState<string[]>([]);
    const [callStatus, setCallStatus] = useState<'idle' | 'dialing' | 'connected' | 'ended'>('idle');
    const [callDuration, setCallDuration] = useState(0);

    // Reset state when opened
    useEffect(() => {
        if (isOpen) {
            setMessage(defaultMessage || '');
            setChannels(['sms', 'whatsapp']);
            setIncludeRoute(!!safeRouteLink);
            setStatus('idle');
            setLogs([]);
            setCallStatus('idle'); // Reset call status
            setCallDuration(0); // Reset call duration
        }
    }, [isOpen, defaultMessage, safeRouteLink]);

    // Call timer
    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (callStatus === 'connected') {
            interval = setInterval(() => setCallDuration(prev => prev + 1), 1000);
        }
        return () => clearInterval(interval);
    }, [callStatus]);

    const formatTime = (secs: number) => {
        const mins = Math.floor(secs / 60);
        const s = secs % 60;
        return `${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    if (!isOpen) return null;

    const toggleChannel = (channel: string) => {
        setChannels(prev =>
            prev.includes(channel)
                ? prev.filter(c => c !== channel)
                : [...prev, channel]
        );
    };

    const handleBroadcast = async () => {
        if (channels.length === 0) return;

        setStatus('sending');
        setLogs(prev => [...prev, `Initiating broadcast for ${channels.length} channels...`]);

        let finalMessage = message || `🚨 ${alertLevel}: Immediate evacuation required in Sector 7.`;
        if (includeRoute && safeRouteLink) {
            finalMessage += `\n\n📍 Safe Route: ${safeRouteLink}`;
        }

        // JURY DEMO PROOF: Trigger real-time actions
        if (channels.includes('whatsapp')) {
            const phoneNumber = '919805621354';
            const encodedMessage = encodeURIComponent(finalMessage);
            // Small delay to let the UI update first
            setTimeout(() => {
                window.open(`https://wa.me/${phoneNumber}?text=${encodedMessage}`, '_blank');
                setLogs(prev => [...prev, `[EXT] Opening WhatsApp Web for ${phoneNumber}...`]);
            }, 1000);
        }

        // LAPTOP DEMO: Visual Call Simulation instead of tel: link
        if (channels.includes('voice')) {
            setTimeout(() => {
                setCallStatus('dialing');
                // Simulate connection after 2 seconds
                setTimeout(() => {
                    setCallStatus('connected');
                    // Simulate call ending after 5 seconds of "speaking"
                    setTimeout(() => {
                        setCallStatus('ended');
                        setTimeout(() => setCallStatus('idle'), 1500);
                        setLogs(prev => [...prev, `[VOICE] Auto-call to District Magistrate completed successfully.`]);
                    }, 6000);
                }, 2000);
            }, 500);
        }

        try {
            const res = await fetch('http://localhost:5000/api/alerts/broadcast', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    level: alertLevel,
                    message,
                    channels,
                    audience
                })
            });

            const data = await res.json();

            if (data.success) {
                // Simulate real-time logs arriving
                data.details.forEach((log: any, i: number) => {
                    setTimeout(() => {
                        setLogs(prev => [...prev, `[${log.timestamp}] ${log.channel.toUpperCase()}: Sent successfully`]);
                        if (i === data.details.length - 1) {
                            setStatus('success');
                            setTimeout(onClose, 2500);
                        }
                    }, i * 800);
                });
            }
        } catch (error) {
            console.error('Broadcast failed', error);
            setStatus('idle');
            setLogs(prev => [...prev, `[ERROR] Connection failed. Retrying...`]);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            {/* CALL OVERLAY */}
            {callStatus !== 'idle' && (
                <div className="absolute inset-0 z-[60] bg-black/90 flex flex-col items-center justify-center animate-in fade-in duration-300">
                    <div className="w-32 h-32 rounded-full bg-indigo-500/20 flex items-center justify-center mb-6 relative">
                        <div className={cn("absolute inset-0 rounded-full border-2 border-indigo-500", callStatus === 'dialing' ? "animate-ping" : "animate-pulse")}></div>
                        <Phone className="w-12 h-12 text-indigo-400" />
                    </div>

                    <h2 className="text-2xl font-bold text-white mb-2">
                        {callStatus === 'dialing' ? 'Dialing District Admin...' : callStatus === 'connected' ? 'Connected' : 'Call Ended'}
                    </h2>

                    {callStatus === 'connected' && (
                        <div className="flex flex-col items-center gap-4">
                            <span className="text-4xl font-mono font-black text-indigo-400">{formatTime(callDuration)}</span>
                            <div className="flex gap-1 h-8 items-end">
                                {[...Array(10)].map((_, i) => (
                                    <div
                                        key={i}
                                        className="w-1.5 bg-indigo-500 rounded-full animate-[bounce_1s_infinite]"
                                        style={{
                                            height: `${Math.random() * 100}%`,
                                            animationDelay: `${i * 0.1}s`
                                        }}
                                    ></div>
                                ))}
                            </div>
                            <p className="text-sm text-white/50 animate-pulse">Playing Automated Alert Message...</p>
                        </div>
                    )}

                    <div className="mt-8 text-white/40 font-mono">
                        +91 82889 88553
                    </div>
                </div>
            )}

            <div className="w-full max-w-xl bg-[#0a0f18] border border-blue-500/20 rounded-xl shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]">

                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-white/10 bg-navy-950/50">
                    <h2 className="flex items-center gap-3 text-xl font-bold text-white tracking-wide">
                        <div className="p-2 bg-red-500/10 rounded-full">
                            <Radio className="w-6 h-6 text-red-500 animate-pulse" />
                        </div>
                        Emergency Broadcast System
                    </h2>
                    <button onClick={onClose} className="text-white/40 hover:text-white transition-colors">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <div className="p-6 space-y-6 overflow-y-auto custom-scrollbar">
                    {/* Channel Selection */}
                    <div className="space-y-3">
                        <label className="text-xs uppercase font-bold text-blue-400 tracking-wider">Select Communication Channels</label>
                        <div className="grid grid-cols-2 gap-3">
                            {[
                                { id: 'sms', label: 'SMS Blast', icon: MessageSquare },
                                { id: 'whatsapp', label: 'WhatsApp', icon: Phone },
                                { id: 'voice', label: 'Voice Call', icon: Phone },
                                { id: 'email', label: 'Email Alerts', icon: Mail },
                                { id: 'radio', label: 'Community Radio', icon: Wifi },
                                { id: 'social', label: 'Social Media', icon: Users },
                            ].map((ch) => {
                                const isSelected = channels.includes(ch.id);
                                return (
                                    <div
                                        key={ch.id}
                                        onClick={() => toggleChannel(ch.id)}
                                        className={cn(
                                            "flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all duration-200 group",
                                            isSelected
                                                ? "bg-blue-600/20 border-blue-500 text-white"
                                                : "bg-navy-900 border-white/5 text-white/60 hover:border-white/20 hover:bg-navy-800"
                                        )}
                                    >
                                        <div className={cn(
                                            "w-5 h-5 rounded flex items-center justify-center border transition-all",
                                            isSelected ? "bg-blue-500 border-blue-500" : "border-white/30 group-hover:border-white/50"
                                        )}>
                                            {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <ch.icon className={cn("w-4 h-4", isSelected ? "text-blue-400" : "text-white/40")} />
                                            <span className="text-sm font-medium">{ch.label}</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Target Audience */}
                    <div className="space-y-3">
                        <label className="text-xs uppercase font-bold text-blue-400 tracking-wider">Target Audience</label>
                        <div className="relative">
                            <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                            <select
                                value={audience}
                                onChange={(e) => setAudience(e.target.value)}
                                className="w-full bg-[#05080c] border border-white/10 rounded-lg py-3 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-blue-500/50 appearance-none cursor-pointer"
                            >
                                <option value="all">All Public (District Wide)</option>
                                <option value="affected">Affected Zones Only (High Precision)</option>
                                <option value="responders">Emergency Responders & Officials</option>
                            </select>
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                                <span className="text-white/40 text-xs">▼</span>
                            </div>
                        </div>
                    </div>

                    {/* Message Area */}
                    <div className="space-y-3">
                        <label className="text-xs uppercase font-bold text-blue-400 tracking-wider">Alert Message</label>
                        <div className="relative">
                            <textarea
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                className="w-full bg-[#05080c] border border-white/10 rounded-lg p-4 text-sm text-white focus:outline-none focus:border-blue-500/50 min-h-[120px] font-mono leading-relaxed resize-none"
                            />
                            <div className="absolute bottom-3 right-3 text-[10px] text-white/30 font-mono">
                                {message.length} chars
                            </div>
                        </div>
                    </div>

                    {/* Real-time Logs */}
                    {logs.length > 0 && (
                        <div className="bg-black/60 rounded-lg p-4 font-mono text-xs space-y-2 max-h-[150px] overflow-y-auto border border-white/10 shadow-inner">
                            <div className="text-blue-400 font-bold mb-2 sticky top-0 bg-black/60 backdrop-blur-sm pb-2 border-b border-white/5">
                                &gt; SYSTEM LOGS
                            </div>
                            {logs.map((log, i) => (
                                <div key={i} className="flex gap-2 text-green-400/90 animate-in fade-in slide-in-from-left-2 duration-300">
                                    <span className="opacity-50">➜</span>
                                    <span>{log}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-white/10 bg-navy-950/30 flex justify-end gap-3">
                    <Button
                        variant="ghost"
                        onClick={onClose}
                        disabled={status === 'sending'}
                        className="text-white/60 hover:text-white hover:bg-white/5"
                    >
                        Cancel
                    </Button>
                    <button
                        onClick={handleBroadcast}
                        disabled={status === 'sending' || channels.length === 0}
                        className={cn(
                            "px-6 py-2.5 rounded-lg font-bold text-sm tracking-wide transition-all duration-300 flex items-center gap-2 shadow-lg",
                            status === 'success'
                                ? "bg-green-600 hover:bg-green-500 text-white shadow-green-900/20"
                                : status === 'sending'
                                    ? "bg-blue-600/50 cursor-wait text-white/50"
                                    : "bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white shadow-red-900/20 hover:shadow-red-500/30 scale-100 hover:scale-[1.02] active:scale-[0.98]"
                        )}
                    >
                        {status === 'sending' ? (
                            <>
                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                Accessing Sat-Link...
                            </>
                        ) : status === 'success' ? (
                            <>
                                <Check className="w-4 h-4" /> Broadcast Complete
                            </>
                        ) : (
                            <>
                                <Send className="w-4 h-4" /> Broadcast Alert
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
