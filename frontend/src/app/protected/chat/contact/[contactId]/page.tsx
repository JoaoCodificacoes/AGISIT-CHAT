'use client';

import {useParams, useRouter} from 'next/navigation';
import {useChat} from "../../../../hooks/useChat";
import {useToast} from "../../../../hooks/useToast";
import {useAuthStatus} from "../../../../hooks/useAuthStatus";
import {useEffect} from "react";
import {LoadingComponent} from "../../../../components/LoadingComponent";
import {MessageWindow} from "../../../../components/MessageWindow";
import {SendMessageForm} from "../../../../components/SendMessageForm";
import ToastNotification from "../../../../components/ToastNotification";

export default function ChatPage() {
    const router = useRouter();
    const params = useParams();
    const contactId = Number(params?.contactId);

    const {toast, toastVisible, showToast} = useToast();
    const {email, loading, isAuthenticated, logout} = useAuthStatus();
    const {messages, sendMessage, user} = useChat(isAuthenticated, showToast, contactId);


    useEffect(() => {
        console.log(`[TODO REMOVE] ChatPage rendered with contactId: ${contactId}, isAuthenticated: ${isAuthenticated}, loading: ${loading}`);
        if (!loading && !isAuthenticated) {
            router.replace('/login');
        }
        else if (!contactId) {
            router.replace('/protected');
        }
    }, [loading, isAuthenticated, router]);

    if (loading || !contactId || !user) return <LoadingComponent />;
    if (!isAuthenticated) return null;

    // TODO verify props order
    return (
        <section className="card chat-page-section">

            <div className="chat-header">
                <h2>Chat</h2>
                <button className="btn" onClick={() => router.push('/protected')}>Back</button>
            </div>

            <MessageWindow messages={messages} userId={user.userId}/>
            <SendMessageForm isAuthenticated={isAuthenticated} onSendMessage={sendMessage}/>
            <ToastNotification message={toast} isVisible={toastVisible}/>
        </section>
    );
}
