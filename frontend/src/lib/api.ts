const GATEWAY_BASE = process.env.NEXT_PUBLIC_GATEWAY_BASE || 'http://localhost:3001/api';

async function request(path: string, opts: RequestInit = {}) {
    const res = await fetch(`${GATEWAY_BASE}${path}`, {
        ...opts,
        headers: {
            'Content-Type': 'application/json',
            ...(opts.headers || {}),
        },
    });
    if (!res.ok) {
        const text = await res.text();
        throw new Error(text || 'API request failed');
    }
    return res.json();
}

// Auth endpoints
export const authApi = {
    me: (token: string) =>
        request('/auth/me', { headers: { Authorization: `Bearer ${token}` } }),
    login: (email: string, password: string) =>
        request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        }),
    register: (email: string, password: string) =>
        request('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        }),
    logout: (token: string) =>
        request('/auth/logout', { method: 'POST', headers: { Authorization: `Bearer ${token}` } }),
};

// Contacts endpoints
export const contactsApi = {
    list: (token: string) =>
        request('/contacts', { headers: { Authorization: `Bearer ${token}` } }),
    add: (token: string, email: string) =>
        request('/contacts', {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            body: JSON.stringify({ email }),
        }),
    remove: (token: string, id: number) =>
        request(`/contacts/${id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
        }),
};

// Users endpoints
export const usersApi = {
    me: (token: string) =>
        request('/users/me', { headers: { Authorization: `Bearer ${token}` } }),
};

// Messages endpoints
export const messagesApi = {
    list: (token: string, contactId: number) =>
        request(`/messages/${contactId}`, { headers: { Authorization: `Bearer ${token}` } }),
    send: (token: string, contactId: number, content: string) =>
        request('/messages', {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            body: JSON.stringify({ contactId, content }),
        }),
};
