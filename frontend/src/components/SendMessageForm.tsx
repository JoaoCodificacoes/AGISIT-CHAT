'use client';

import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SendHorizonal } from "lucide-react";

interface SendMessageFormProps {
    isAuthenticated: boolean;
    onSendMessage: (input: string) => Promise<void>;
}

export function SendMessageForm({ isAuthenticated, onSendMessage }: SendMessageFormProps) {
    const [input, setInput] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!isAuthenticated || !input.trim()) return;

        try {

            const messageToSend = input;
            setInput('');
            await onSendMessage(messageToSend);
        } catch (error) {
            // If sending fails, restore the input so the user can retry
            setInput(input);
            console.error("Failed to send message:", error);
        }
    };

    return (

        <form onSubmit={handleSubmit} className="flex w-full items-center space-x-2 p-4 border-t">
            <Input
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="Type a message..."

                disabled={!isAuthenticated}
                autoComplete="off"
            />
            <Button
                type="submit"
                size="icon"
                disabled={!isAuthenticated || !input.trim()}
            >
                <SendHorizonal className="h-4 w-4" />
                <span className="sr-only">Send message</span>
            </Button>
        </form>
    );
}