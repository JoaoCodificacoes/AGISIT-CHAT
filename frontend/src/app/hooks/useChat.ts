import {useCallback, useEffect, useState} from 'react';
import {contactsApi, messagesApi, usersApi} from '../../lib/api';
import {useSocket} from "../components/SocketProvider";

interface Message {
    id: number;
    senderId: number;
    contactId: number;
    content: string;
    createdAt: string;
}

interface AuthUser {
    userId: number;
    email: string;
    createdAt: string;
}

export function useChat(
    isAuthenticated: boolean,
    showToast: (message: string) => void,
    contactId: number
) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [user, setUser] = useState<AuthUser | null>(null);

    const socket = useSocket();

    // Simple helper to get the token (since this logic is common across contact functions)
    const getToken = useCallback(() => sessionStorage.getItem('token'), []);

    // 1. Load User (R) - Memoized for use in useEffect and other methods
    const loadUser = useCallback(async () => {
        const token = getToken();
        if (!token) return;

        try {
            const data = await usersApi.me(token);
            setUser(data);
        } catch (err: any) {
            console.error('[useChat] Error loading user:', err);
            showToast(err.message || 'Failed to load user.');
        }
    }, [getToken, showToast]);

    // 2. Load Messages (R) - Memoized for use in useEffect and other methods
    const loadMessages = useCallback(async () => {
        const token = getToken();
        if (!token) return;

        try {
            const data = await messagesApi.list(token, "contact", contactId,);
            setMessages(data);
        } catch (err: any) {
            console.error('[useChat] Error loading messages:', err);
            showToast(err.message || 'Failed to load user.');
        }
    }, [getToken, showToast]);

    // 3. Send Message (C)
    const sendMessage = useCallback(async (input: string) => {
        const token = getToken();
        if (!token || !input.trim()) return;
        try {
            await messagesApi.send(token, input.trim(), contactId,);
        } catch (err: any) {
            showToast(err.message || 'Error sending message');
            throw err; // Re-throw to allow form component to handle input reset if needed
        }
    }, [getToken, showToast]);

    // Initial fetch when authenticated status changes to true
    useEffect(() => {
        if (isAuthenticated && contactId) {
            loadUser();
            loadMessages();
        } else {
            setMessages([]); // Clear messages if user logs out
            setUser(null); // Set user null if user logs out
        }
    }, [isAuthenticated, contactId, loadUser, loadMessages]); // IMPORTANT: Depend on loadUser and loadMessages to run when needed

    // Real-time updates via WebSocket
    useEffect(() => { // TODO add toast
        if (!socket) {
            console.log('[useChat] Not connected to WebSocket');
            return;
        }

        socket.on("messages:new", (msg) => {
            setMessages(prev => {
                if (contactId != msg.contactId /* || user?.userId == msg.senderId*/) {
                    console.log("DIFFERENT CONTACT");
                    return prev;
                }
                if (prev.length <= 0) return [msg];
                const last = prev[prev.length - 1];
                const lastTime = new Date(last.createdAt).getTime();
                if (msg.id > last.id || (new Date(msg.createdAt).getTime() - lastTime) > 5000) {
                    console.log("TIME END");
                    return [...prev, msg];
                }
                console.log("I GOT HERE");
                return prev;
            });
        });

        return () => {
            socket.off("messages:new");
        };
    }, [socket]);

    return {messages, sendMessage, user};
}
