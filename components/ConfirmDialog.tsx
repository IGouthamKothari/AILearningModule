'use client';

import { createContext, useContext, useState, ReactNode } from 'react';

interface ConfirmDialogOptions {
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    variant?: 'danger' | 'warning' | 'info';
}

interface ConfirmDialogContextType {
    confirm: (options: ConfirmDialogOptions) => Promise<boolean>;
}

const ConfirmDialogContext = createContext<ConfirmDialogContextType | undefined>(undefined);

export function ConfirmDialogProvider({ children }: { children: ReactNode }) {
    const [isOpen, setIsOpen] = useState(false);
    const [options, setOptions] = useState<ConfirmDialogOptions>({
        title: '',
        message: '',
        confirmText: 'Confirm',
        cancelText: 'Cancel',
        variant: 'info'
    });
    const [resolver, setResolver] = useState<((value: boolean) => void) | null>(null);

    const confirm = (opts: ConfirmDialogOptions): Promise<boolean> => {
        return new Promise((resolve) => {
            setOptions({
                ...opts,
                confirmText: opts.confirmText || 'Confirm',
                cancelText: opts.cancelText || 'Cancel',
                variant: opts.variant || 'info'
            });
            setIsOpen(true);
            setResolver(() => resolve);
        });
    };

    const handleConfirm = () => {
        if (resolver) resolver(true);
        setIsOpen(false);
    };

    const handleCancel = () => {
        if (resolver) resolver(false);
        setIsOpen(false);
    };

    const variantStyles = {
        danger: {
            icon: '⚠️',
            iconBg: 'bg-red-900/20',
            iconColor: 'text-red-400',
            confirmBg: 'bg-red-600 hover:bg-red-500',
            border: 'border-red-500/30'
        },
        warning: {
            icon: '⚡',
            iconBg: 'bg-yellow-900/20',
            iconColor: 'text-yellow-400',
            confirmBg: 'bg-yellow-600 hover:bg-yellow-500',
            border: 'border-yellow-500/30'
        },
        info: {
            icon: 'ℹ️',
            iconBg: 'bg-blue-900/20',
            iconColor: 'text-blue-400',
            confirmBg: 'bg-blue-600 hover:bg-blue-500',
            border: 'border-blue-500/30'
        }
    };

    const style = variantStyles[options.variant || 'info'];

    return (
        <ConfirmDialogContext.Provider value={{ confirm }}>
            {children}

            {/* Modal Overlay */}
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
                    <div
                        className={`bg-gray-900 border-2 ${style.border} rounded-2xl shadow-2xl max-w-md w-full p-6 animate-in zoom-in-95 duration-200`}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Icon */}
                        <div className={`w-12 h-12 rounded-full ${style.iconBg} flex items-center justify-center mb-4`}>
                            <span className={`text-2xl ${style.iconColor}`}>{style.icon}</span>
                        </div>

                        {/* Title */}
                        <h3 className="text-xl font-bold text-white mb-2">
                            {options.title}
                        </h3>

                        {/* Message */}
                        <p className="text-gray-400 mb-6 leading-relaxed">
                            {options.message}
                        </p>

                        {/* Actions */}
                        <div className="flex gap-3">
                            <button
                                onClick={handleCancel}
                                className="flex-1 px-4 py-2.5 bg-gray-800 hover:bg-gray-700 text-white rounded-lg font-semibold transition border border-gray-700"
                            >
                                {options.cancelText}
                            </button>
                            <button
                                onClick={handleConfirm}
                                className={`flex-1 px-4 py-2.5 ${style.confirmBg} text-white rounded-lg font-semibold transition shadow-lg`}
                            >
                                {options.confirmText}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </ConfirmDialogContext.Provider>
    );
}

export function useConfirm() {
    const context = useContext(ConfirmDialogContext);
    if (!context) {
        throw new Error('useConfirm must be used within ConfirmDialogProvider');
    }
    return context.confirm;
}
