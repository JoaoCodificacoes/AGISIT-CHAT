'use client';
import React, {useEffect} from 'react';
import {useRouter} from 'next/navigation';
import ToastNotification from "../components/ToastNotification";
import {useToast} from '../hooks/useToast';
import {useAuthStatus} from '../hooks/useAuthStatus';
import {useContacts} from "../hooks/useContacts";

import AddContactForm from './../components/AddContactForm';
import ContactList from './../components/ContactList';
import {LoadingComponent} from "../components/LoadingComponent";

export default function ProtectedPage() {
    const router = useRouter();

    const {toast, toastVisible, showToast} = useToast();
    const {email, loading, isAuthenticated, logout} = useAuthStatus();
    const {contacts, addContact, removeContact} = useContacts(isAuthenticated, showToast);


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

            <hr className="section-divider"/>

            <h3>Your contacts</h3>

            <AddContactForm
                isAuthenticated={isAuthenticated}
                onAddContact={addContact}
            />

            <ToastNotification message={toast} isVisible={toastVisible}/>


            <ContactList
                contacts={contacts}
                removeContact={removeContact}
            />
        </section>
    );
}