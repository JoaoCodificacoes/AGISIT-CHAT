'use client';

import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';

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
        }
    };

    return (
        <form onSubmit={handleSubmit} className="flex w-full items-center space-x-2">
            <Input
                type="email"
                placeholder="Add contact by email"
                value={newEmail}
                onChange={e => setNewEmail(e.target.value)}
                required
                className="flex-grow"
            />
            <Button type="submit">
                <PlusCircle className="mr-2 h-4 w-4" /> Add
            </Button>
        </form>
    );
}