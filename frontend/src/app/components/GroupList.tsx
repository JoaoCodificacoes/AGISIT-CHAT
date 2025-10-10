'use client';
import React from 'react';
import { useRouter } from 'next/navigation';

interface Group {
    id: number;
    name: string;
    creatorId: number;
    members: { userId: number }[];
    createdAt: string;
}

interface GroupListProps {
    groups: Group[];
    onLeaveGroup: (groupId: number) => Promise<void>;
}

export default function GroupList({ groups, onLeaveGroup }: GroupListProps) {
    const router = useRouter();

    if (groups.length === 0) {
        return <p>No groups yet.</p>;
    }

    return (
        <ul className="group-list">
            {groups.map((g) => (
                <li key={g.id} className="group-item flex justify-between items-center gap-2">
                    <div className="group-item-details">
                        <button
                            className="btn btn-remove-group"
                            title="Leave Group"
                            onClick={() => onLeaveGroup(g.id)}
                            aria-label="Leave Group"
                        >
                            ×
                        </button>
                        {g.name}
                    </div>
                    <button
                        className="btn"
                        onClick={() => router.push(`/protected/chat/group/${g.id}`)}
                    >
                        Open Chat
                    </button>
                </li>
            ))}
        </ul>
    );
}
