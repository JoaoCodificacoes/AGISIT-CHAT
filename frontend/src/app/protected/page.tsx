'use client';
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import ToastNotification from "../components/ToastNotification";
import { useToast } from '../hooks/useToast';
import { useAuthStatus } from '../hooks/useAuthStatus';
import { useContacts } from "../hooks/useContacts";
import { useGroups } from "../hooks/useGroups";

import AddContactForm from './../components/AddContactForm';
import ContactList from './../components/ContactList';
import {LoadingComponent} from "../components/LoadingComponent";
import AddGroupForm from './../components/AddGroupForm';
import GroupList from './../components/GroupList';

export default function ProtectedPage() {
    const router = useRouter();

    const { toast, toastVisible, showToast } = useToast();
    const { email, loading, isAuthenticated, logout, fetchUser } = useAuthStatus();
    const { contacts, addContact, removeContact } = useContacts(isAuthenticated, showToast);
    const { groups, createGroup, leaveGroup } = useGroups(isAuthenticated, showToast);

    const [activeTab, setActiveTab] = useState<'contacts' | 'groups'>('contacts');

    useEffect(() => {
        if (!loading && !isAuthenticated) {
            router.replace('/login');
        }
    }, [loading, isAuthenticated, router]);

    if (loading) return <LoadingComponent />;
    if (!isAuthenticated) return null;

    return (
        <section className="card account-page-section">
            <h2>Account</h2>
            {email && <p>You are logged in as: <strong>{email}</strong></p>}

            <div className="account-logout-container">
                <button className="btn" onClick={logout}>Logout</button>
            </div>

            <hr className="section-divider" />

            <div className="flex justify-center gap-4 mb-4">
                <button
                    className={`btn ${activeTab === 'contacts' ? 'btn-active' : ''}`}
                    onClick={() => setActiveTab('contacts')}
                >
                    Contacts
                </button>
                <button
                    className={`btn ${activeTab === 'groups' ? 'btn-active' : ''}`}
                    onClick={() => setActiveTab('groups')}
                >
                    Groups
                </button>
            </div>

            <ToastNotification message={toast} isVisible={toastVisible} />

            {activeTab === 'contacts' ? (
                <>
                    <h3>Your Contacts</h3>
                    <AddContactForm
                        isAuthenticated={isAuthenticated}
                        onAddContact={addContact}
                    />
                    <ContactList
                        contacts={contacts}
                        removeContact={removeContact}
                    />
                </>
            ) : (
                <>
                    <h3>Your Groups</h3>
                    <AddGroupForm
                        contacts={contacts}
                        onAddGroup={createGroup}
                    />
                    <GroupList
                        groups={groups}
                        onLeaveGroup={leaveGroup}
                    />
                </>
            )}
        </section>
    );
}
