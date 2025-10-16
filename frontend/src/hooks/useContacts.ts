import { useState, useEffect, useCallback } from 'react';
import { contactsApi } from '@/lib/api';
import {useSocket} from "@/components/SocketProvider";

interface Contact {
    id: number;
    email: string;
    createdAt: string;
}

interface UseContactsResult {
    contacts: Contact[];
    addContact: (email: string) => Promise<void>;
    removeContact: (id: number) => Promise<void>;
}


export function useContacts(isAuthenticated: boolean, showToast: (message: string) => void): UseContactsResult {
    const [contacts, setContacts] = useState<Contact[]>([]);
    const socket = useSocket();


    const getToken = useCallback(() => sessionStorage.getItem('token'), []);


    const fetchContacts = useCallback(async () => {
        const token = getToken();
        if (!token) return;

        try {
            const data = await contactsApi.list(token);
            setContacts(data);
        } catch (err: any) {
            console.error('[useContacts] Error fetching contacts:', err);
            showToast(err.message || 'Failed to load contacts.');
        }
    }, [getToken, showToast]);


    // 2. Add Contact (C)
    const addContact = useCallback(async (email: string) => {
        const token = getToken();
        if (!token || !email.trim()) return;

        try {
            await contactsApi.add(token, email.trim());
        } catch (err: any) {
            showToast(err.message || 'Error adding contact');
            throw err;
        }
    }, [getToken, showToast]);


    // 3. Remove Contact (D)
    const removeContact = useCallback(async (id: number) => {
        const token = getToken();
        if (!token) return;

        try {
            await contactsApi.remove(token, id);
            setContacts(prev => prev.filter(c => c.id !== id));
        } catch (err: any) {
            showToast(err.message || 'Error removing contact');
        }
    }, [getToken, showToast]);


    useEffect(() => {
        if (isAuthenticated) {
            fetchContacts();
        } else {
            setContacts([]); // Clear contacts if user logs out
        }
    }, [isAuthenticated, fetchContacts]); // IMPORTANT: Depend on fetchContacts to run when needed


    useEffect(() => {
        if (!socket) return;

        const handlers = {
            "contacts:new": (contact: Contact) => {
                setContacts(prev => (prev.some(c => c.id === contact.id) ? prev : [contact, ...prev]));
                showToast(`New contact added: ${contact.email}`);
            },
            "contacts:removed": (contactId: number) => {
                setContacts(prev => prev.filter(c => c.id !== contactId));
                showToast("A contact was removed.");
            },
        };

        Object.entries(handlers).forEach(([event, handler]) => socket.on(event, handler));
        return () => Object.entries(handlers).forEach(([event, handler]) => socket.off(event, handler));
    }, [socket, showToast]);


    return {
        contacts,
        addContact,
        removeContact,
    };
}