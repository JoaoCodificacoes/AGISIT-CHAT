'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {messagesApi, authApi, usersApi} from '../../../../lib/api';
import { useSocket } from "../../../components/SocketProvider";

interface Message {
    id: number;
    senderId: number;
    contactId: number;
    content: string;
    createdAt: string;
}

interface AuthUser {
    userId: number;
    email: string;
    createdAt: string;
}

export default function ChatPage() {
    const params = useParams();
    const router = useRouter();
    const contactId = Number(params?.contactId);

    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<AuthUser | null>(null);

    const socket = useSocket();

    const getToken = () => (typeof window !== 'undefined' ? sessionStorage.getItem('token') : null);

    const loadUser = async () => {
        const token = getToken();
        if (!token) return router.replace('/login');
        const data = await usersApi.me(token); // <-- use usersApi
        setUser({ userId: data.userId, email: data.email, createdAt: data.createdAt });
    };

    const loadMessages = async () => {
        const token = getToken();
        if (!token) return router.replace('/login');
        const data = await messagesApi.list(token, contactId);
        setMessages(data);
    };

    const sendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        const token = getToken();
        if (!token || !input.trim()) return;

        await messagesApi.send(token, contactId, input.trim());
        setInput('');
        await loadMessages();
    };

    // TODO maybe this is not needed in our context, we fetch the message, we dont reload to receive new ones
    /*
    const sendMessage = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!input.trim()) return;

        if (socket) {
            socket.emit("message:send", {
                contactId,
                content: input.trim(),
            });
            return;
        }

        // There is no need for the
        const token = getToken();
        if (!token) return;

        await messagesApi.send(token, contactId, input.trim());
        setInput('');
        await loadMessages();
    };
    */

    useEffect(() => {
        if (!contactId) return;
        (async () => {
            try {
                await loadUser();
                await loadMessages();
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        })();
    }, [contactId]);

    useEffect(() => {
        if (!socket) return;

        socket.on("message:new", (msg) => {
            setMessages((prev) => {
                if (contactId != msg.contactId || user?.userId == msg.senderId) {
                    return prev; // Ignore messages from other contacts and that I sent
                }
                else if (prev.length <= 0) {
                    return [msg];
                }
                const lastId = prev[prev.length - 1].id;
                const lastTimestamp = new Date(prev[prev.length - 1].createdAt).getTime();
                if (msg.id > lastId || (new Date(msg.createdAt).getTime() - lastTimestamp) > 5000) {
                    return [...prev, msg]; // Message must be more recent than the last one (with a tolerance for close timestamps)
                }
                return prev;
            });
        });

        return () => {
            socket?.off("message:new");
        };
    }, [socket]);

    if (!contactId) return <div className="card" style={{ margin: '40px auto', maxWidth: 720 }}>Invalid contact</div>;
    if (loading || !user) return <p>Loading…</p>;

    return (
        <section className="card" style={{ margin: '40px auto', maxWidth: 720 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2>Chat</h2>
                <button className="btn" onClick={() => router.push('/protected')}>Back</button>
            </div>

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
                {messages.map(m => {
                    const isMine = m.senderId === user.userId;
                    return (
                        <div key={m.id} style={{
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
                        }}>
                            {m.content}
                            <div style={{ fontSize: 11, color: isMine ? '#d1d5db' : '#9ca3af', marginTop: 4 }}>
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
        </section>
    );
}
