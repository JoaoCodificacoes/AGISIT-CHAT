'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { MessageSquare, LogOut } from 'lucide-react';

interface Group {
    id: number;
    name: string;
}

interface GroupListProps {
    groups: Group[];
    onLeaveGroup: (groupId: number) => Promise<void>;
}

export default function GroupList({ groups, onLeaveGroup }: GroupListProps) {
    const router = useRouter();

    const handleChatClick = (group: Group) => {
        // Create a URL that includes the group name as a query parameter
        const href = `/protected/chat/group/${group.id}?name=${encodeURIComponent(group.name)}`;
        router.push(href);
    };

    if (groups.length === 0) {
        return <p className="text-sm text-muted-foreground text-center py-4">You are not in any groups.</p>;
    }

    return (
        <div className="space-y-2">
            {groups.map((group) => (
                <div
                    key={group.id}
                    className="flex items-center justify-between p-2 border rounded-md"
                >
                    <span className="font-medium">{group.name}</span>
                    <div className="flex items-center space-x-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleChatClick(group)}
                        >
                            <MessageSquare className="mr-2 h-4 w-4" /> Chat
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            title="Leave Group"
                            onClick={() => onLeaveGroup(group.id)}
                        >
                            <LogOut className="h-4 w-4 text-destructive" />
                        </Button>
                    </div>
                </div>
            ))}
        </div>
    );
}