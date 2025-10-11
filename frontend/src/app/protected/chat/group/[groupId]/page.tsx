'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useToast } from '../../../../hooks/useToast';
import { useAuthStatus } from '../../../../hooks/useAuthStatus';
import { LoadingComponent } from '../../../../components/LoadingComponent';
import { MessageWindow } from '../../../../components/MessageWindow';
import { SendMessageForm } from '../../../../components/SendMessageForm';
import ToastNotification from '../../../../components/ToastNotification';
import { useGroupChat } from "../../../../hooks/useGroupChat";

export default function GroupChatPage() {
    const router = useRouter();
    const params = useParams();
    const groupId = Number(params?.groupId);

    const { toast, toastVisible, showToast } = useToast();
    const { isAuthenticated, loading: authLoading } = useAuthStatus();
    const { messages, sendMessage, user } = useGroupChat(isAuthenticated, showToast, groupId);


    console.log('[GroupChatPage] Render check:', {
        authLoading,
        isAuthenticated,
        params,
        groupId,
        isUserSet: !!user
    });

    useEffect(() => {
        if (!authLoading && !isAuthenticated) {
            router.replace('/login');
        }
        else if (!authLoading && params?.id && isNaN(groupId)) {
            router.replace('/protected');
        }
    }, [authLoading, isAuthenticated, params, groupId, router]);


    if (authLoading || isNaN(groupId) || !user) {
        return <LoadingComponent />;
    }

    if (!isAuthenticated) return null;

    return (
        <section className="card chat-page-section">
            <div className="chat-header">
                <h2>Group Chat #{groupId}</h2>
                <button className="btn" onClick={() => router.push('/protected')}>Back</button>
            </div>
            <MessageWindow messages={messages} userId={user.userId} />
            <SendMessageForm isAuthenticated={isAuthenticated} onSendMessage={sendMessage} />
            <ToastNotification message={toast} isVisible={toastVisible} />
        </section>
    );
}