import { useCallback, useEffect, useState } from 'react';
import { messagesApi } from '@/lib/api';
import { useSocket } from "@/components/SocketProvider";
import { useAuthStatus } from './useAuthStatus';
import { useToast } from "@/hooks/use-toast";

interface Message {
    id: number;
    content: string;
    createdAt: string;
    senderId: number;
    contactId?: number;
    sender?: { email: string };
}

export function useChat(contactId: number) {
    const { toast } = useToast();
    const { user, token, isAuthenticated } = useAuthStatus();
    const socket = useSocket();

    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const showToast = useCallback((message: string, variant: "default" | "destructive" = "default") => {
        toast({
            title: variant === "destructive" ? "Error" : "Success",
            description: message,
            variant: variant,
        });
    }, [toast]);

    useEffect(() => {
        if (isAuthenticated && token && contactId) {
            const fetchMessages = async () => {
                setIsLoading(true);
                try {
                    const messagesData = await messagesApi.list(token, 'contact', contactId);
                    setMessages(messagesData);
                } catch (err: any) {
                    showToast(err.message || 'Failed to load messages.', "destructive");
                } finally {
                    setIsLoading(false);
                }
            };
            fetchMessages();
        }
    }, [isAuthenticated, token, contactId, showToast]);

    const sendMessage = useCallback(async (content: string) => {
        if (!token || !content.trim()) return;
        try {
            await messagesApi.send(token, content.trim(), contactId, undefined);
        } catch (err: any) {
            showToast(err.message || 'Error sending message', "destructive");
            throw err;
        }
    }, [token, contactId, showToast]);

    useEffect(() => {
        if (!socket) return;
        const handleNewMessage = (newMessage: Message) => {
            if (newMessage.contactId === contactId) {
                setMessages((prevMessages) => [...prevMessages, newMessage]);
            }
        };
        socket.on("messages:new", handleNewMessage);
        return () => {
            socket.off("messages:new", handleNewMessage);
        };
    }, [socket, contactId]);


    return { messages, sendMessage, isLoading, currentUser: user };
}