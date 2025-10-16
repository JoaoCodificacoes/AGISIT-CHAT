'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSocket } from "@/components/SocketProvider";
import {useToast} from "@/hooks/use-toast";
import {useAuthStatus} from "@/hooks/useAuthStatus";
import {Socket} from "socket.io-client";

interface UseNotificationReturn {
    notifications: string[];
    readNotifications: () => void;
    clearNotifications: () => void;
    askNotifications: () => void;
}

export function useNotifications(): UseNotificationReturn {
    const socket = useSocket();
    const { isAuthenticated } = useAuthStatus();
    const [notifications, setNotifications] = useState<string[]>([]);

    const readNotifications = useCallback(() => {
        if (!socket) return;
        socket.emit('notifications:read');
    }, [socket]);

    const clearNotifications = useCallback(() => {
        if (!isAuthenticated) {
            setNotifications([]);
        }
    }, [isAuthenticated]);

    const askNotifications = useCallback(() => {
        if (!socket) return;
        socket.emit('notifications:ask');
    }, [socket]);

    useEffect(() => {
        if (!socket) return;
        const handlePendingNotifications = (newNotifications: string[]) => {
            setNotifications(newNotifications);
        };
        socket.on("notifications:pending", handlePendingNotifications);
        return () => {
            socket.off("notifications:pending", handlePendingNotifications);
        };
    }, [socket]);

    return { notifications, readNotifications, clearNotifications, askNotifications };

}