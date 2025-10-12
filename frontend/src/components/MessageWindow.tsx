'use client';

import { useEffect, useRef } from 'react';
import { cn } from "@/lib/utils";
import {getUserColor} from "@/lib/color-utils";



interface Message {
    id: number;
    content: string;
    createdAt: string;
    senderId: number;
    sender?: {
        email: string;
    };
}

export function MessageWindow({ messages, userId }: { messages: Message[]; userId: number }) {
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    return (
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 ? (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                    No messages yet. Say hi!
                </div>
            ) : (
                messages.map((message) => {

                    const colorClass = getUserColor(message.senderId);

                    return (
                        <MessageBubble
                            key={message.id}
                            message={message}
                            isMine={message.senderId === userId}
                            colorClass={colorClass}
                        />
                    );
                })
            )}
        </div>
    );
}


function MessageBubble({ message, isMine, colorClass }: { message: Message; isMine: boolean; colorClass: string }) {
    return (
        <div className={cn("flex", isMine ? "justify-end" : "justify-start")}>
            <div className="flex flex-col max-w-sm">

                {message.sender && !isMine && (
                    <span className="text-xs text-muted-foreground mb-1 px-1">
                        {message.sender.email}
                    </span>
                )}


                <div
                    className={cn(
                        "p-3 rounded-lg",
                        isMine
                            ? "bg-primary text-primary-foreground"
                            : colorClass
                    )}
                >
                    <p className="text-sm">{message.content}</p>
                </div>


                <span className={cn("text-xs text-muted-foreground mt-1", isMine ? "text-right" : "text-left")}>
                    {new Date(message.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                    })}
                </span>
            </div>
        </div>
    );
}