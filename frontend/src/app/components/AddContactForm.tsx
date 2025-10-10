
import React, { useState } from 'react';

interface AddContactFormProps {
    isAuthenticated: boolean;
    onAddContact: (email: string) => Promise<void>;
}

export default function AddContactForm({ isAuthenticated, onAddContact }: AddContactFormProps) {
    const [newEmail, setNewEmail] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!isAuthenticated || !newEmail.trim()) return;

        try {
            await onAddContact(newEmail);
            setNewEmail('');
        } catch (error) {
            // Error handling (showToast) is done by the parent's addContact function,
            // but we ensure the input is cleared only on successful API call.
        }
    };

    return (
        <form onSubmit={handleSubmit} className="add-contact-form">
            <input
                className="input"
                type="email"
                placeholder="Add contact email"
                value={newEmail}
                onChange={e => setNewEmail(e.target.value)}
                required
            />
            <button className="btn" type="submit">Add</button>
        </form>
    );
}