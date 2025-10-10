'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {messagesApi, usersApi} from '../../../../../lib/api';
import { useSocket } from "../../../../components/SocketProvider";

interface GroupMessage {
    id: number;
    senderId: number;
    groupId: number;
    content: string;
    createdAt: string;
}

interface AuthUser {
    userId: number;
    email: string;
    createdAt: string;
}

export default function GroupChatPage() {
    const params = useParams();
    const router = useRouter();
    const groupId = Number(params?.id);

    const [messages, setMessages] = useState<GroupMessage[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<AuthUser | null>(null);

    const socket = useSocket();

    const getToken = () => (typeof window !== 'undefined' ? sessionStorage.getItem('token') : null);

    const loadUser = async () => {
        const token = getToken();
        if (!token) return router.replace('/login');
        const data = await usersApi.me(token);
        setUser({ userId: data.userId, email: data.email, createdAt: data.createdAt });
    };

    const loadMessages = async () => {
        const token = getToken();
        if (!token) return router.replace('/login');
        const data = await messagesApi.list(token, groupId);
        setMessages(data);
    };

    const sendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        const token = getToken();
        if (!token || !input.trim()) return;

        await messagesApi.send(token, groupId, input.trim());
        setInput('');
    };

    useEffect(() => {
        if (!groupId) return;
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
    }, [groupId]);

    useEffect(() => {
        if (!socket) return;

        socket.on("groups:messages:new", (msg: GroupMessage) => {
            if (msg.groupId !== groupId || msg.senderId === user?.userId) return;

            setMessages(prev => [...prev, msg]);
        });

        return () => {
            socket?.off("groups:messages:new");
        };
    }, [socket, groupId, user]);

    if (!groupId) return <div className="card" style={{ margin: '40px auto', maxWidth: 720 }}>Invalid group</div>;
    if (loading || !user) return <p>Loading…</p>;

    return (
        <section className="card chat-page-section">
            <div className="chat-header">
                <h2>Group Chat #{groupId}</h2>
                <button className="btn" onClick={() => router.push('/protected')}>Back</button>
            </div>

            <div className="message-window">
                {messages.length === 0 && <div className="message-empty-state">No messages yet. Say hi!</div>}
                {messages.map(m => {
                    const isMine = m.senderId === user.userId;
                    const bubbleClass = isMine ? 'message-mine' : 'message-theirs';
                    return (
                        <div key={m.id} className={`message-bubble ${bubbleClass}`}>
                            {m.content}
                            <div className="message-timestamp">
                                {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </div>
                        </div>
                    );
                })}
            </div>

            <form onSubmit={sendMessage} className="message-form">
                <input
                    className="input"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    placeholder="Type a message"
                />
                <button className="btn" type="submit">Send</button>
            </form>
        </section>
    );
}
