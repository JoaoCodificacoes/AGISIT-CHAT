import React from 'react';
import { useRouter } from 'next/navigation';

interface Contact {
    id: number;
    email: string;
    createdAt: string;
}

interface ContactListProps {
    contacts: Contact[];
    removeContact: (id: number) => void;
}

export default function ContactList({ contacts, removeContact }: ContactListProps) {
    const router = useRouter();

    return (
        <ul className="contact-list">
            {contacts.length === 0 && <li>No Contact Found.</li>}
            {contacts.map(c => (
                <li key={c.id} className="contact-item">
                    <div className="contact-item-details">
                        <button
                            className="btn btn-remove-contact"
                            title="Remove Contact"
                            onClick={() => removeContact(c.id)}
                            aria-label="Remove Contact"
                        >
                            ×
                        </button>
                        {c.email}
                    </div>
                    <button className="btn" onClick={() => router.push(`/protected/chat/contact/${c.id}`)}>Chat</button>
                </li>
            ))}
        </ul>
    );
}