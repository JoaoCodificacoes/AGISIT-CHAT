'use client';

import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Suspense } from 'react'; // 1. Import Suspense

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

import { useAuthStatus } from '@/hooks/useAuthStatus';
import { useChat } from "@/hooks/useChat";
import { LoadingComponent } from "@/components/LoadingComponent";
import { MessageWindow } from "@/components/MessageWindow";
import { SendMessageForm } from "@/components/SendMessageForm";


function ChatClient() {
    const params = useParams();
    const searchParams = useSearchParams();
    const contactId = Number(params?.contactId);
    const contactEmail = searchParams.get('email');

    const { isAuthenticated } = useAuthStatus();
    const { messages, sendMessage, isLoading, currentUser } = useChat(contactId);

    if (isLoading || !currentUser) {
        return <LoadingComponent message="Loading chat..." />;
    }

    return (
        <div className="container py-8">
            <Card className="flex flex-col h-[85vh] max-w-4xl mx-auto">
                <CardHeader className="flex flex-row items-center justify-between border-b">
                    <div className="flex items-center space-x-4">
                        <Button variant="ghost" size="icon" asChild>
                            <Link href="/protected">
                                <ArrowLeft className="h-4 w-4" />
                            </Link>
                        </Button>
                        <div>
                            <CardTitle>Chat with {contactEmail || '...'}</CardTitle>
                        </div>
                    </div>
                </CardHeader>

                <CardContent className="flex-1 flex flex-col p-0 overflow-y-hidden">
                    <MessageWindow messages={messages} userId={currentUser.id} />
                    <SendMessageForm isAuthenticated={isAuthenticated} onSendMessage={sendMessage} />
                </CardContent>
            </Card>
        </div>
    );
}


export default function ContactChatPage() {
    return (
        <Suspense fallback={<LoadingComponent message="Loading chat..." />}>
            <ChatClient />
        </Suspense>
    );
}