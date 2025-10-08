'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {authApi, contactsApi, usersApi} from "../../lib/api";
import { useSocket } from "../components/SocketProvider";

export default function ProtectedPage() {
    const router = useRouter();
    const [email, setEmail] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [contacts, setContacts] = useState<{ id: number; email: string; createdAt: string }[]>([]);
    const [newEmail, setNewEmail] = useState('');
    const [toast, setToast] = useState<string | null>(null);
    const [toastVisible, setToastVisible] = useState(false);

    const socket = useSocket();

    const getToken = () => sessionStorage.getItem('token');

    const fetchMe = async () => {
        const token = getToken();
        if (!token) {
            console.log('[fetchMe] No token, redirecting to login');
            return router.replace('/login');
        }

        if (!socket) {
            console.log('[fetchMe] No socket, redirecting to login');
            return router.replace('/login');
        }

        console.log('[fetchMe] Calling authApi.me with token:', token);
        try {
            const data = await authApi.me(token);
            console.log('[fetchMe] Response:', data);
            setEmail(data.email || null);
        } catch (err) {
            console.error('[fetchMe] Error:', err);
        }
    };

    const fetchContacts = async () => {
        const token = getToken();
        if (!token) return;
        console.log('[fetchContacts] Calling contactsApi.list with token:', token);
        try {
            const data = await contactsApi.list(token);
            console.log('[fetchContacts] Response:', data);
            setContacts(data);
        } catch (err) {
            console.error('[fetchContacts] Error:', err);
        }
    };

    const addContact = async (e: React.FormEvent) => {
        e.preventDefault();
        const token = getToken();
        if (!token) return;
        try {
            await contactsApi.add(token, newEmail);
            setNewEmail('');
        } catch (err: any) {
            showToast(err.message || 'Error adding contact');
        }
    };

    const removeContact = async (id: number) => {
        const token = getToken();
        if (!token) return;
        try {
            await contactsApi.remove(token, id);
            await fetchContacts();
        } catch (err: any) {
            showToast(err.message || 'Error removing contact');
        }
    };

    useEffect(() => {
        (async () => {
            try {
                await fetchMe();
                await fetchContacts();
            } catch {
                sessionStorage.removeItem('token');
                router.replace('/login');
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    useEffect(() => {
        if (!socket) return;

        socket.on("contacts:new", (contact) => {
            setContacts((prev) => {
                if (prev.length <= 0) {
                    return [contact];
                }
                const lastId = prev[prev.length - 1].id;
                const lastTimestamp = new Date(prev[prev.length - 1].createdAt).getTime();
                if (contact.id > lastId || (new Date(contact.createdAt).getTime() - lastTimestamp) > 5000) {
                    return [contact, ...prev]; // Contact must be more recent than the last one (with a tolerance for close timestamps)
                }
                return prev;
            });
        });

        return () => {
            socket?.off("contacts:new");
        };
    }, [socket]);

    const logout = () => {
        sessionStorage.removeItem('token');
        router.replace('/');
    };

    const showToast = (message: string) => {
        setToast(message);
        setToastVisible(true);
        setTimeout(() => setToastVisible(false), 2500);
        setTimeout(() => setToast(null), 3000);
    };

    if (loading) return <section className="card" style={{ margin: '40px auto', maxWidth: 720 }}>Loading...</section>;

    return (
        <section className="card" style={{ margin: '40px auto', maxWidth: 720, position: 'relative' }}>
            <h2>Account</h2>
            {email && <p>You are logged in as: <strong>{email}</strong></p>}
            <div style={{ marginTop: 16 }}>
                <button className="btn" onClick={logout}>Logout</button>
            </div>

            <hr style={{ margin: '24px 0' }} />

            <h3>Your contacts</h3>
            <form onSubmit={addContact} style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <input className="input" type="email" placeholder="Add contact email" value={newEmail} onChange={e => setNewEmail(e.target.value)} required />
                <button className="btn" type="submit">Add</button>
            </form>

            {toast && (
                <div
                    role="status"
                    aria-live="polite"
                    style={{
                        marginTop: 8,
                        padding: '10px 12px',
                        borderRadius: 6,
                        background: '#fde8e8',
                        border: '1px solid #f5c2c7',
                        color: '#b91c1c',
                        fontSize: 14,
                        boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
                        opacity: toastVisible ? 1 : 0,
                        transition: 'opacity 0.5s ease',
                    }}
                >
                    {toast}
                </div>
            )}

            <ul style={{ marginTop: 16 }}>
                {contacts.length === 0 && <li>No Contact Found.</li>}
                {contacts.map(c => (
                    <li key={c.id} style={{ padding: '6px 0', display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                            <button
                                className="btn"
                                style={{
                                    background: '#fde8e8',
                                    color: '#b91c1c',
                                    border: 'none',
                                    borderRadius: '50%',
                                    width: 24,
                                    height: 24,
                                    fontWeight: 'bold',
                                    cursor: 'pointer',
                                    marginRight: 8,
                                }}
                                title="Remove Contact"
                                onClick={() => removeContact(c.id)}
                                aria-label="Remove Contact"
                            >
                                ×
                            </button>
                            {c.email}
                        </div>
                        <button className="btn" onClick={() => router.push(`/protected/chat/${c.id}`)}>Chat</button>
                    </li>
                ))}
            </ul>
        </section>
    );
}
