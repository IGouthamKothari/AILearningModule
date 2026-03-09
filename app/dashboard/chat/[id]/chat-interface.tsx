
'use client';

import { useState, useRef, useEffect, useActionState } from 'react';
import { sendMessage } from '@/app/actions/chat';

interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    type?: string;
    createdAt: string;
}

export default function ChatInterface({ assignmentId, initialHistory }: { assignmentId: string, initialHistory: Message[] }) {
    const [messages, setMessages] = useState<Message[]>(initialHistory);
    const [inputValue, setInputValue] = useState('');
    const [isGeneratingImage, setIsGeneratingImage] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    const [state, formAction, isPending] = useActionState(async (prevState: any, formData: FormData) => {
        const text = formData.get('message') as string;
        if (!text.trim()) return;

        const tempId = Date.now().toString();
        const newUserMsg: Message = {
            id: tempId,
            role: 'user',
            content: text,
            type: 'text',
            createdAt: new Date().toISOString()
        };
        setMessages(prev => [...prev, newUserMsg]);
        setInputValue('');

        try {
            await sendMessage(assignmentId, text);

            // 2. Background Check: Does this need a visual?
            // "Fire and forget" from UI perspective, but we await to show it if it happens
            const { checkAndGenerateVisual } = await import('@/app/actions/image');

            const visualResult: any = await checkAndGenerateVisual(assignmentId);

            if (visualResult?.success && visualResult?.url) {
                const newAiImageMsg: Message = {
                    id: Date.now().toString() + '-img',
                    role: 'assistant',
                    content: visualResult.url,
                    type: 'image',
                    createdAt: new Date().toISOString()
                };
                setMessages(prev => [...prev, newAiImageMsg]);
            }

        } catch (e) {
            console.error(e);
        }
    }, null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    useEffect(() => {
        setMessages(initialHistory);
    }, [initialHistory]);

    async function handleVisualize() {
        if (isGeneratingImage || isPending) return;
        setIsGeneratingImage(true);
        try {
            const { generateContextualImage } = await import('@/app/actions/image');
            const result = await generateContextualImage(assignmentId);
            if (result.success && result.url) {
                const newMsg: Message = {
                    id: Date.now().toString(),
                    role: 'assistant',
                    content: result.url,
                    type: 'image',
                    createdAt: new Date().toISOString()
                };
                setMessages(prev => [...prev, newMsg]);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setIsGeneratingImage(false);
        }
    }

    return (
        <div className="h-full flex flex-col p-4 space-y-4">
            <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-6 px-4 py-8 custom-scrollbar">
                {messages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
                        <div className="w-16 h-16 bg-blue-600/20 rounded-full flex items-center justify-center">
                            <span className="text-3xl">🤖</span>
                        </div>
                        <h2 className="text-xl font-bold text-gray-300">Ready to start?</h2>
                        <p className="text-gray-500 max-w-sm">Type your first question above to begin your learning session with the AI mentor.</p>
                    </div>
                )}
                {messages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] rounded-2xl px-5 py-3 shadow-sm ${msg.role === 'user'
                            ? 'bg-blue-600 text-white rounded-br-none'
                            : 'bg-gray-800 text-gray-100 border border-gray-700 rounded-bl-none'
                            }`}>
                            {msg.type === 'image' ? (
                                <div className="space-y-2">
                                    <p className="text-xs text-gray-400 mb-1">AI Generated Visual:</p>
                                    <img
                                        src={msg.content}
                                        alt="AI Visual"
                                        className="rounded-lg max-w-full h-auto border border-gray-700 bg-black/50"
                                        onError={(e) => {
                                            console.error('Image failed to load:', msg.content);
                                            e.currentTarget.style.display = 'none';
                                            const errorMsg = document.createElement('p');
                                            errorMsg.className = 'text-red-400 text-xs';
                                            errorMsg.textContent = '⚠️ Image failed to load. The AI image generation may have encountered an error.';
                                            e.currentTarget.parentElement?.appendChild(errorMsg);
                                        }}
                                    />
                                </div>
                            ) : (
                                <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
                            )}
                            <span className="text-[10px] mt-2 block opacity-40 text-right" suppressHydrationWarning>
                                {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                        </div>
                    </div>
                ))}
                {(isPending || isGeneratingImage) && (
                    <div className="flex justify-start">
                        <div className="bg-gray-800 p-3 rounded-xl rounded-bl-none flex items-center space-x-2">
                            <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></span>
                            <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-100"></span>
                            <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-200"></span>
                        </div>
                    </div>
                )}
            </div>

            <div className="bg-gray-900/80 border border-gray-800 rounded-2xl p-2 backdrop-blur-sm sticky bottom-0">
                <form action={formAction} className="flex items-center gap-2">
                    <input
                        name="message"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        placeholder="Ask message..."
                        className="flex-1 bg-transparent border-none focus:ring-0 text-white p-3 text-sm placeholder-gray-500"
                        disabled={isPending || isGeneratingImage}
                    />
                    <button
                        type="button"
                        onClick={handleVisualize}
                        disabled={isPending || isGeneratingImage}
                        title="Generate AI Diagram"
                        className={`p-3 rounded-xl transition-all ${isPending || isGeneratingImage
                            ? 'text-gray-600 cursor-not-allowed'
                            : 'text-purple-400 hover:bg-purple-500/10'
                            }`}
                    >
                        {isGeneratingImage ? (
                            <div className="w-5 h-5 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
                        ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                            </svg>
                        )}
                    </button>
                    <button
                        type="submit"
                        disabled={isPending || isGeneratingImage || !inputValue.trim()}
                        className={`p-3 rounded-xl transition-all ${isPending || isGeneratingImage || !inputValue.trim()
                            ? 'text-gray-600 cursor-not-allowed'
                            : 'text-blue-400 hover:bg-blue-500/10'
                            }`}
                    >
                        {isPending ? (
                            <div className="w-5 h-5 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
                        ) : (
                            <svg className="w-6 h-6 rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                            </svg>
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
}
