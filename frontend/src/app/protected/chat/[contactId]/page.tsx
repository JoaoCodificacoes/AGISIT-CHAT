'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {messagesApi} from "../../../../lib/api";
import {useEffect, useMemo, useState} from 'react';
import {useParams, useRouter} from 'next/navigation';

interface Message {
    id: number;
    userId: number;
    contactId: number;
    content: string;
    createdAt: string;
}

export default function ChatPage() {
    const params = useParams();
    const router = useRouter();
    const contactId = Number(params?.contactId);
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(true);
    const [userId, setUserId] = useState<number | null>(null);
    const apiBase = useMemo(() => process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:3001', []);

    const getToken =
        () => (typeof window !== 'undefined' ? localStorage.getItem('token') : null);

    const loadUser = async () => {
        const token = getToken();
        if (!token) {
            router.replace('/login');
            return;
        }
        const res = await fetch(`${apiBase}/users/me`, {
            headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error(await res.text());
        const data = await res.json();
        setUserId(data.userId);
        console.log(userId);
    };
    const params = useParams();
    const router = useRouter();
    const contactId = Number(params?.contactId);

    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(true);

    const getToken = () => (typeof window !== 'undefined' ? localStorage.getItem('token') : null);

    const loadMessages = async () => {
        const token = getToken();
        if (!token) return router.replace('/login');
        const data = await messagesApi.list(token, contactId);
        setMessages(data);
    };
    const loadMessages = async () => {
        const token = getToken();
        if (!token) {
            router.replace('/login');
            return;
        }
        const res = await fetch(`${apiBase}/messages/${contactId}`, {
            headers: {Authorization: `Bearer ${token}`},
        });
        if (!res.ok) throw new Error(await res.text());
        const data = await res.json();
        setMessages(data);
    };

    useEffect(() => {
        console.log("contactId atualizado:", contactId);
        if (!contactId) return;
        (async () => {
            try {
                await loadUser();
                await loadMessages();
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        })();
    }, [contactId]);
    const sendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        const token = getToken();
        if (!token || !input.trim()) return;

        await messagesApi.send(token, contactId, input.trim());
        setInput('');
        await loadMessages();
    };

    useEffect(() => {
        if (!contactId) return;
        (async () => {
            try {
                await loadMessages();
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        })();
    }, [contactId]);

    if (!contactId) return <div className="card" style={{ margin: '40px auto', maxWidth: 720 }}>Invalid contact</div>;
    useEffect(() => {
        console.log("userId atualizado:", userId);
    }, [userId]);

    const sendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        const token = getToken();
        if (!token || !input.trim()) return;
        const res = await fetch(`${apiBase}/messages`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json', Authorization: `Bearer ${token}`},
            body: JSON.stringify({contactId, content: input.trim()}),
        });
        if (!res.ok) {
            alert('Failed to send message');
            return;
        }
        setInput('');
        await loadMessages();
    };

    if (!contactId)
        return <div className="card" style={{margin: '40px auto', maxWidth: 720}}>Invalid contact</div>;

    return (
        <section className="card" style={{ margin: '40px auto', maxWidth: 720 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2>Chat</h2>
                <button className="btn" onClick={() => router.push('/protected')}>Back</button>
            </div>

            {loading ? (
                <p>Loading…</p>
            ) : (
                <>
                    <div style={{
                        border: '1px solid #ddd',
                        borderRadius: 8,
                        minHeight: 240,
                        padding: 12,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                        marginBottom: 12,
                        maxHeight: 400,
                        overflowY: 'auto',
                    }}>
                        {messages.length === 0 && <div style={{ color: '#FFFFFF' }}>No messages yet. Say hi!</div>}
    if (loading || userId === null) { // TODO Put this looking good
        return <p>Loading…</p>;
    }

    return (
        <section className="card" style={{margin: '40px auto', maxWidth: 720}}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                <h2>Chat</h2>
                <button className="btn" onClick={() => router.push('/protected')}>Back</button>
            </div>
            {loading ? (
                <p>Loading…</p>
            ) : (
                <>
                    <div style={{
                        border: '1px solid #ddd',
                        borderRadius: 8,
                        minHeight: 240,
                        padding: 12,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                        marginBottom: 12,
                        maxHeight: 400,
                        overflowY: 'auto',
                    }}>
                        {messages.length === 0 && <div style={{color: '#FFFFFF'}}>No messages yet. Say hi!</div>}

                        {messages.map(m => {
                            const isMine = m.userId === 1231; // TODO: decode token for real userId
                            return (
                                <div
                                    key={m.id}
                                    style={{
                                        alignSelf: isMine ? 'flex-end' : 'flex-start',
                                        background: isMine ? '#2563eb' : '#374151',
                                        color: isMine ? '#fff' : '#e5e7eb',
                                        padding: '8px 12px',
                                        borderRadius: 12,
                                        maxWidth: '70%',
                                        whiteSpace: 'pre-wrap',
                                        wordBreak: 'break-word',
                                        fontSize: 14,
                                        textAlign: isMine ? 'right' : 'left',
                                    }}
                                >
                                    {m.content}
                                    <div style={{
                                        fontSize: 11,
                                        color: isMine ? '#d1d5db' : '#9ca3af',
                                        marginTop: 4,
                                    }}>
                                        {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <form onSubmit={sendMessage} style={{ display: 'flex', gap: 8 }}>
                        <input className="input" value={input} onChange={e => setInput(e.target.value)} placeholder="Type a message" />
                        <button className="btn" type="submit">Send</button>
                    </form>
                </>
            )}
        </section>
    );

                        {messages.map(m => {
                            const isMine = userId !== null && m.userId === userId;
                            return (
                                <div
                                    key={m.id}
                                    style={{
                                        alignSelf: isMine ? 'flex-end' : 'flex-start',
                                        background: isMine ? '#2563eb' : '#374151', // blue for mine, gray for others
                                        color: isMine ? '#fff' : '#e5e7eb',         // white text for mine, light gray text for others
                                        padding: '8px 12px',
                                        borderRadius: 12,
                                        maxWidth: '70%',
                                        whiteSpace: 'pre-wrap',
                                        wordBreak: 'break-word',
                                        fontSize: 14,
                                        textAlign: isMine ? 'right' : 'left',
                                    }}
                                >
                                    {m.content}
                                    <div
                                        style={{
                                            fontSize: 11,
                                            color: isMine ? '#d1d5db' : '#9ca3af', // lighter timestamp colors
                                            marginTop: 4,
                                        }}
                                    >
                                        {new Date(m.createdAt).toLocaleTimeString([], {
                                            hour: '2-digit',
                                            minute: '2-digit'
                                        })}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    <form onSubmit={sendMessage} style={{display: 'flex', gap: 8}}>
                        <input className="input" value={input} onChange={e => setInput(e.target.value)}
                               placeholder="Type a message"/>
                        <button className="btn" type="submit">Send</button>
                    </form>
                </>
            )}
        </section>
    );
}
