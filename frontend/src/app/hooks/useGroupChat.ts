import {useCallback, useEffect, useState} from 'react';
import {messagesApi, usersApi} from '../../lib/api';
import {useSocket} from "../components/SocketProvider";

interface Message {
    id: number;
    senderId: number;
    groupId?: number;
    content: string;
    createdAt: string;
}

interface AuthUser {
    userId: number;
    email: string;
}


export function useGroupChat(
    isAuthenticated: boolean,
    showToast: (message: string) => void,
    groupId: number
) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [user, setUser] = useState<AuthUser | null>(null);
    const socket = useSocket();


    console.log('[useGroupChat] Hook rendered with:', { isAuthenticated, groupId, isUserSet: !!user });

    const getToken = useCallback(() => sessionStorage.getItem('token'), []);

    const loadUser = useCallback(async () => {

        console.log('[useGroupChat] ==> Step A: Running loadUser()...');
        const token = getToken();
        if (!token) {
            console.log('[useGroupChat] ==> Step B: No token found. Aborting.');
            return;
        }

        try {
            const data = await usersApi.me(token);

            console.log('[useGroupChat] ==> Step C: Received user data from API:', data);
            setUser(data);
            console.log('[useGroupChat] ==> Step D: setUser has been called.');
        } catch (err: any) {
            console.error('[useGroupChat] ==> ERROR loading user:', err);
            showToast(err.message || 'Failed to load user.');
        }
    }, [getToken, showToast]);


    const loadMessages = useCallback(async () => {
        console.log('[useGroupChat] ==> Running loadMessages()...');
        const token = getToken();
        if (!token || !groupId) {
            console.log('[useGroupChat] ==> No token or groupId. Aborting message load.');
            return;
        }

        try {
            const data = await messagesApi.list(token, 'group', groupId,);
            console.log('[useGroupChat] ==> Received messages from API:', data);
            setMessages(data);
        } catch (err: any) {
            console.error('[useGroupChat] ==> ERROR loading messages:', err);
            showToast(err.message || 'Failed to load group messages.');
        }
    }, [getToken, showToast, groupId]);

    const sendMessage = useCallback(async (input: string) => {
        const token = getToken();
        if (!token || !input.trim() || !groupId) return;
        try {

            await messagesApi.send(token, input.trim(), undefined, groupId,);
        } catch (err: any) {
            showToast(err.message || 'Error sending message');
            throw err;
        }
    }, [getToken, showToast, groupId]);

    useEffect(() => {

        console.log('[useGroupChat] Main useEffect triggered. Checking conditions...');
        if (isAuthenticated && !isNaN(groupId)) {
            console.log('[useGroupChat] Conditions MET. Calling loadUser() and loadMessages().');
            loadUser();
            loadMessages();
        } else {
            console.log('[useGroupChat] Conditions NOT met. Clearing state.');
            setMessages([]);
            setUser(null);
        }
    }, [isAuthenticated, groupId, loadUser, loadMessages]);

    useEffect(() => {
        if (!socket) return;

        console.log('[useGroupChat] Attaching WebSocket listener for "messages:new".');
        const handleNewMessage = (msg: Message) => {
            console.log('[useGroupChat] WebSocket received "messages:new":', msg);
            setMessages(prev => {
                if (groupId !== msg.groupId) {
                    console.log('[useGroupChat] Message ignored (different groupId).');
                    return prev;
                }
                if (prev.some(m => m.id === msg.id)) {
                    console.log('[useGroupChat] Message ignored (duplicate).');
                    return prev;
                }
                console.log('[useGroupChat] Adding new message to state.');
                return [...prev, msg];
            });
        };

        socket.on("messages:new", handleNewMessage);

        return () => {
            console.log('[useGroupChat] Cleaning up WebSocket listener for "messages:new".');
            socket.off("messages:new", handleNewMessage);
        };
    }, [socket, groupId]);

    return {messages, sendMessage, user};
}