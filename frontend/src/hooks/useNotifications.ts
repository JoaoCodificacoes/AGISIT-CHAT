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

export function useNotifications(socket: Socket | null , isAuthenticated: boolean): UseNotificationReturn {

    const [notifications, setNotifications] = useState<string[]>([]);

    const readNotifications = useCallback(() => {
        if (!socket) return;
        console.log("[NOTIFICATIONS] Marking notifications as read");
        socket.emit('notifications:read');
    }, [socket]);

    const clearNotifications = useCallback(() => {
        if (!isAuthenticated) {
            console.log("[NOTIFICATIONS] CLEAR NOTIFICATIONS");
            setNotifications([]);
        }
    }, [isAuthenticated]);

    const askNotifications = useCallback(() => {
        if (!socket) return;
        console.log("[NOTIFICATIONS] Asking for notifications");
        socket.emit('notifications:ask');
    }, [socket]);

    useEffect(() => {
        console.log(`[NOTIFICATIONS]:`, notifications);
    }, [notifications]);

    useEffect(() => {
        if (!socket) return;
        const handlePendingNotifications = (newNotifications: string[]) => {
            console.log("[NOTIFICATIONS:handlePendingNotifications]", newNotifications);
            setNotifications(newNotifications);
        };
        socket.on("notifications:pending", handlePendingNotifications);
        return () => {
            socket.off("notifications:pending", handlePendingNotifications);
        };
    }, [socket]);

    return { notifications, readNotifications, clearNotifications, askNotifications };

}