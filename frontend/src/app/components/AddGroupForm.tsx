'use client';
import React, { useState } from 'react';

interface Contact {
    id: number;
    email: string;
}

interface AddGroupFormProps {
    contacts: Contact[];
    onAddGroup: (name: string, memberIds: number[]) => Promise<void>;
}

export default function AddGroupForm({ contacts, onAddGroup }: AddGroupFormProps) {
    const [name, setName] = useState('');
    const [selectedContacts, setSelectedContacts] = useState<number[]>([]);

    const handleCheckboxChange = (id: number) => {
        setSelectedContacts(prev => {
            const newSelection = prev.includes(id) ? prev.filter(cid => cid !== id) : [...prev, id];
            console.log('[DEBUG] Selected contacts updated:', newSelection);
            return newSelection;
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        console.log('[DEBUG] Submitting group with name:', name);
        console.log('[DEBUG] Selected contacts on submit:', selectedContacts);

        if (!name.trim()) {
            console.warn('[DEBUG] Group name is empty, aborting submit.');
            return;
        }

        await onAddGroup(name, selectedContacts);

        setName('');
        setSelectedContacts([]);
    };

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 p-3 border rounded-lg">
            <h4 className="text-lg font-semibold">Create New Group</h4>

            <input
                className="input"
                placeholder="Group name"
                value={name}
                onChange={e => setName(e.target.value)}
            />

            <div className="max-h-40 overflow-y-auto border rounded p-2">
                {contacts.length > 0 ? (
                    contacts.map(contact => (
                        <label key={contact.id} className="flex items-center gap-2 mb-1">
                            <input
                                type="checkbox"
                                checked={selectedContacts.includes(contact.id)}
                                onChange={() => handleCheckboxChange(contact.id)}
                            />
                            {contact.email}
                        </label>
                    ))
                ) : (
                    <p className="text-sm text-gray-500">No contacts available.</p>
                )}
            </div>

            <button type="submit" className="btn">
                Create Group
            </button>
        </form>
    );
}
