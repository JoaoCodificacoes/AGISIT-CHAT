import { useEffect, useRef } from 'react';


interface Message {
    id: number;
    content: string;
    createdAt: string;
    senderId: number;
    contactId?: number;
    groupId?: number;
    sender?: {
        email: string;
    };
}



export function MessageWindow({ messages, userId }: { messages: Message[]; userId: number }) {
    const containerRef = useRef<HTMLDivElement>(null);

    // This scroll logic works perfectly for any chat type.
    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;
        el.scrollTop = el.scrollHeight;
    }, [messages]);

    return (
        <div ref={containerRef} className="message-window" style={{ overflowY: 'auto' }}>
            {messages.length === 0 && (
                <div className="message-empty-state">No messages yet. Say hi!</div>
            )}
            {messages.map((m) => (
                <MessageBubble
                    key={m.id}
                    message={m}
                    isMine={m.senderId === userId}
                />
            ))}
        </div>
    );
}



function MessageBubble({ message, isMine }: { message: Message, isMine: boolean }) {
    const bubbleClass = isMine ? 'message-mine' : 'message-theirs';

    return (
        <div className={`message-bubble ${bubbleClass}`}>
            {}
            {message.sender && !isMine && (
                <div className="message-sender-name">
                    {message.sender.email}
                </div>
            )}

            {message.content}

            <div className="message-timestamp">
                {new Date(message.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit'
                })}
            </div>
        </div>
    );
}