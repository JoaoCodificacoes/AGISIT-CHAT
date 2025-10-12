'use client';

import React, { useState, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { PlusCircle, X } from 'lucide-react';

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
    const [selectedContacts, setSelectedContacts] = useState<Contact[]>([]);
    const [open, setOpen] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    // Filter out contacts we select
    const unselectedContacts = contacts.filter(
        contact => !selectedContacts.some(selected => selected.id === contact.id)
    );

    const handleSelectContact = (contact: Contact) => {
        setSelectedContacts(prev => [...prev, contact]);
        setOpen(false);
        inputRef.current?.focus();
    };

    const handleRemoveContact = (contactId: number) => {
        setSelectedContacts(prev => prev.filter(c => c.id !== contactId));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim()) return;

        const memberIds = selectedContacts.map(c => c.id);
        await onAddGroup(name, memberIds);

        setName('');
        setSelectedContacts([]);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <Label htmlFor="group-name">Group Name</Label>
                <Input
                    id="group-name"
                    placeholder="My awesome group"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    required
                />
            </div>

            <div>
                <Label>Members</Label>
                <div className="flex flex-wrap gap-1 p-2 border rounded-md min-h-[40px]">
                    {selectedContacts.map(contact => (
                        <Badge key={contact.id} variant="secondary">
                            {contact.email}
                            <button
                                type="button"
                                className="ml-1 rounded-full outline-none ring-offset-background focus:ring-2 focus:ring-ring focus:ring-offset-2"
                                onClick={() => handleRemoveContact(contact.id)}
                            >
                                <X className="h-3 w-3 text-muted-foreground hover:text-foreground" />
                            </button>
                        </Badge>
                    ))}

                    <Popover open={open} onOpenChange={setOpen}>
                        <PopoverTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-auto p-1 text-sm">
                                + Add members
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[300px] p-0" align="start">
                            <Command>
                                <CommandInput placeholder="Search contacts..." />
                                <CommandList>
                                    <CommandEmpty>No contacts found.</CommandEmpty>
                                    <CommandGroup>
                                        {unselectedContacts.map(contact => (
                                            <CommandItem
                                                key={contact.id}
                                                onSelect={() => handleSelectContact(contact)}
                                            >
                                                {contact.email}
                                            </CommandItem>
                                        ))}
                                    </CommandGroup>
                                </CommandList>
                            </Command>
                        </PopoverContent>
                    </Popover>
                </div>
            </div>

            <Button type="submit" className="w-full">
                <PlusCircle className="mr-2 h-4 w-4" /> Create Group
            </Button>
        </form>
    );
}