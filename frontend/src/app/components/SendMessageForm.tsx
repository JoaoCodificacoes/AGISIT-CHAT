import React, { useState }  from "react";

interface SendMessageFormProps {
    isAuthenticated: boolean;
    onSendMessage: (input: string) => Promise<void>;
}

export function SendMessageForm({ isAuthenticated, onSendMessage}: SendMessageFormProps){
    const [input, setInput] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!isAuthenticated || !input.trim()) return;

        try {
            await onSendMessage(input);
            setInput('');
        } catch (error) {
            // Error handling (showToast) is done by the parent's addContact function,
            // but we ensure the input is cleared only on successful API call.
        }
    };

    return (
        <form onSubmit={handleSubmit} className="message-form">
            <input
                className="input"
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="Type a message"
            />
            <button className="btn" type="submit">Send</button>
        </form>
    );
}
