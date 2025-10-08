// app/components/ToastNotification.tsx
'use client';
import React from 'react';

interface ToastNotificationProps {
    message: string | null;
    isVisible: boolean;
}

/**
 * Renders a small, temporary notification for user feedback (e.g., success or error).
 * @param message The text content of the notification.
 * @param isVisible Controls the visibility/opacity for CSS transitions.
 */
export default function ToastNotification({ message, isVisible }: ToastNotificationProps) {
    if (!message) {
        return null;
    }

    return (
        <div
            role="status"
            aria-live="polite"
            style={{
                marginTop: 8,
                padding: '10px 12px',
                borderRadius: 6,
                background: '#fde8e8',
                border: '1px solid #f5c2c7',
                color: '#b91c1c',
                fontSize: 14,
                boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
                opacity: isVisible ? 1 : 0,
                transition: 'opacity 0.5s ease',
            }}
        >
            {message}
        </div>
    );
}