'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { MessageSquare, Trash2 } from 'lucide-react';

interface Contact {
    id: number;
    email: string;
}

interface ContactListProps {
    contacts: Contact[];
    removeContact: (id: number) => void;
}

export default function ContactList({ contacts, removeContact }: ContactListProps) {
    const router = useRouter();

    const handleChatClick = (contact: Contact) => {
        const href = `/protected/chat/contact/${contact.id}?email=${encodeURIComponent(contact.email)}`;
        router.push(href);
    };

    if (contacts.length === 0) {
        return <p className="text-sm text-muted-foreground text-center py-4">No contacts found.</p>;
    }

    return (
        <div className="space-y-2">
            {contacts.map(contact => (
                <div
                    key={contact.id}
                    className="flex items-center justify-between p-2 border rounded-md"
                >
                    <span className="font-medium">{contact.email}</span>
                    <div className="flex items-center space-x-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleChatClick(contact)}
                        >
                            <MessageSquare className="mr-2 h-4 w-4" /> Chat
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            title="Remove Contact"
                            onClick={() => removeContact(contact.id)}
                        >
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            ))}
        </div>
    );
}