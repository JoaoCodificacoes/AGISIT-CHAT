'use client';
import React from 'react';

export default function TabSwitcher({ activeTab, setActiveTab }: { activeTab: string; setActiveTab: (tab: string) => void }) {
    return (
        <div className="flex gap-2 mb-4">
            <button className={`btn ${activeTab === 'contacts' ? 'btn-active' : ''}`} onClick={() => setActiveTab('contacts')}>
                Contacts
            </button>
            <button className={`btn ${activeTab === 'groups' ? 'btn-active' : ''}`} onClick={() => setActiveTab('groups')}>
                Groups
            </button>
        </div>
    );
}
