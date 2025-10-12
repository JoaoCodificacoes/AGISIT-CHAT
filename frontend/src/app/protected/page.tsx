'use client';

import React, { useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuthStatus } from '@/hooks/useAuthStatus';
import { useContacts } from "@/hooks/useContacts";
import { useGroups } from "@/hooks/useGroups";
import AddContactForm from '../../components/AddContactForm';
import ContactList from '../../components/ContactList';
import AddGroupForm from '../../components/AddGroupForm';
import GroupList from '../../components/GroupList';
import { useToast } from "@/hooks/use-toast";

export default function ProtectedPage() {
    const { user, isAuthenticated } = useAuthStatus();
    const { toast } = useToast();

    const showToast = useCallback(
        (message: string, variant: "default" | "destructive" = "default") => {
            toast({
                title: variant === "destructive" ? "Error" : "Success",
                description: message,
                variant,
            });
        },
        [toast]
    );

    const { contacts, addContact, removeContact } = useContacts(isAuthenticated, showToast);
    const { groups, createGroup, leaveGroup } = useGroups(isAuthenticated, showToast);

    return (
        <div className="w-full max-w-7xl mx-auto px-6 py-8">
            <Card className="max-w-4xl mx-auto" aria-labelledby="dashboard-title">
                <CardHeader>
                    <CardTitle id="dashboard-title">Dashboard</CardTitle>
                    <CardDescription>
                        You are logged in as: <strong>{user?.email}</strong>
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Tabs defaultValue="contacts" className="w-full">
                        <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="contacts">Contacts</TabsTrigger>
                            <TabsTrigger value="groups">Groups</TabsTrigger>
                        </TabsList>

                        <TabsContent value="contacts" className="mt-4 space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Your Contacts</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <AddContactForm
                                        isAuthenticated={isAuthenticated}
                                        onAddContact={addContact}
                                    />
                                    <ContactList contacts={contacts} removeContact={removeContact} />
                                </CardContent>
                            </Card>
                        </TabsContent>

                        <TabsContent value="groups" className="mt-4 space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Your Groups</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <AddGroupForm contacts={contacts} onAddGroup={createGroup} />
                                    <GroupList groups={groups} onLeaveGroup={leaveGroup} />
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>
                </CardContent>
            </Card>
        </div>
    );
}
