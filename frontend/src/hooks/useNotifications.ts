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
    loading: boolean;
}


const STORAGE_KEY = "notifications";

export function useNotifications(): UseNotificationReturn {
    const socket = useSocket();
    const { isAuthenticated, logout } = useAuthStatus();
    const [notifications, setNotifications] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);

    const getSessionNotifications = () => {
        const stored = sessionStorage.getItem(STORAGE_KEY);
        return stored ? JSON.parse(stored) as string[] : [];
    };

    const setSessionNotifications = (notifications: string[], clearFlag: boolean) => {
        if (clearFlag && notifications.length <= 0) {
            sessionStorage.removeItem(STORAGE_KEY);
            return;
        }
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(notifications));
    };

    const hasSessionNotification = () => {
        return sessionStorage.getItem(STORAGE_KEY) !== null;
    }

    const setAllNotificationsTypes = (notifications: string[], clearFlag: boolean) => {
        setLoading(true);
        setNotifications(notifications);
        setSessionNotifications(notifications, clearFlag);
        setLoading(false);
    };

    const readNotifications = useCallback(() => {
        if (!socket) return;
        console.log("READ NOTIFICATIONS");
        socket.emit('notifications:read');
    }, [socket]);

    const clearNotifications = useCallback(() => {
        console.log("CLEAR NOTIFICATIONS");
        setAllNotificationsTypes([], true);
    }, [logout]);

    const askNotifications = useCallback(() => {
        if (!socket || hasSessionNotification()) return;
        console.log("ASK NOTIFICATIONS");
        socket.emit('notifications:ask');
    }, [socket]);

    useEffect(() => {
        if (!socket) {
            return;
        }
        const handlePendingNotifications = (newNotifications: string[]) => {
            console.log("PENDING NOTIFICATIONS", newNotifications);
            setAllNotificationsTypes(newNotifications, false);
        };
        socket.on("notifications:pending", handlePendingNotifications);
        return () => {
            socket.off("notifications:pending", handlePendingNotifications);
        };
    }, [socket]);

    useEffect(() => {
        setLoading(true);
        setNotifications(getSessionNotifications());
        setLoading(false);
    }, []);

    return { notifications, readNotifications, clearNotifications, askNotifications, loading };

}