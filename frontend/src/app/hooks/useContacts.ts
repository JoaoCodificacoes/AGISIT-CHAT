
import { useState, useEffect, useCallback } from 'react';
import { contactsApi } from '../../lib/api';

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

/**
 * Handles state and CRUD operations for the user's contact list.
 * @param isAuthenticated - Flag from useAuthStatus to trigger initial fetch.
 * @param showToast - Function from useToast to display error messages.
 */
export function useContacts(isAuthenticated: boolean, showToast: (message: string) => void): UseContactsResult {
    const [contacts, setContacts] = useState<Contact[]>([]);

    // Simple helper to get the token (since this logic is common across contact functions)
    const getToken = useCallback(() => sessionStorage.getItem('token'), []);

    // 1. Fetch Contacts (R) - Memoized for use in useEffect and other methods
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
        if (!token) return;

        try {
            await contactsApi.add(token, email);
            // Refresh list after successful addition
            await fetchContacts();
        } catch (err: any) {
            showToast(err.message || 'Error adding contact');
            throw err; // Re-throw to allow form component to handle input reset if needed
        }
    }, [getToken, fetchContacts, showToast]);


    // 3. Remove Contact (D)
    const removeContact = useCallback(async (id: number) => {
        const token = getToken();
        if (!token) return;

        try {
            await contactsApi.remove(token, id);
            // Refresh list after successful removal
            await fetchContacts();
        } catch (err: any) {
            showToast(err.message || 'Error removing contact');
        }
    }, [getToken, fetchContacts, showToast]);

    // Initial fetch when authenticated status changes to true
    useEffect(() => {
        if (isAuthenticated) {
            fetchContacts();
        } else {
            setContacts([]); // Clear contacts if user logs out
        }
    }, [isAuthenticated, fetchContacts]); // IMPORTANT: Depend on fetchContacts to run when needed

    return {
        contacts,
        addContact,
        removeContact,
    };
}