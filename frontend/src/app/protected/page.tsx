'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function ProtectedPage() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [contacts, setContacts] = useState<{ id: number; email: string; createdAt: string }[]>([]);
  const [newEmail, setNewEmail] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [toastVisible, setToastVisible] = useState(false);
  const apiBase = useMemo(() => process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:3001', []);

  const getToken = () => localStorage.getItem('token');

  const fetchMe = async () => {
    const token = getToken();
    if (!token) { router.replace('/login'); return; }
    const r = await fetch(apiBase + '/auth/me', { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) throw new Error(await r.text());
    const data = await r.json();
    setEmail(data.email || null);
  };


  const removeContact = async (id: number) => {
      const token = getToken();
      if (!token) return;
      try {;
          const r = await fetch(apiBase + '/contacts/' + id, {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${token}` },
          });
          if (!r.ok) {
              let message = ' Error Removing Contact';
              try {
                  const data = await r.json();
                  if (data?.message) message = Array.isArray(data.message) ? data.message.join(', ') : String(data.message);
              } catch (_) {
                  try { message = await r.text(); } catch {} // fallback
              }
              showToast(message || 'Error Removing Contact');
              return;
          }
          await fetchContacts();
      } catch (err) {
          showToast((err as any)?.message || 'Error Removing Contact');
      }
  };

  const fetchContacts = async () => {
    const token = getToken();
    if (!token) { return; }
    const r = await fetch(apiBase + '/contacts', { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) throw new Error(await r.text());
    const data = await r.json();
    setContacts(data);
  };

  useEffect(() => {
    (async () => {
      try {
        await fetchMe();
        await fetchContacts();
      } catch (e) {
        localStorage.removeItem('token');
        router.replace('/login');
      } finally {
        setLoading(false);
      }
    })();
  }, [router, apiBase]);

  const logout = () => {
    localStorage.removeItem('token');
    router.replace('/');
  };

  // Helper to show a fading toast message
  const showToast = (message: string) => {
    setToast(message);
    setToastVisible(true);
    // Start fade out after 2.5s, remove after 3s
    window.setTimeout(() => setToastVisible(false), 2500);
    window.setTimeout(() => setToast(null), 3000);
  };

  const addContact = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getToken();
    if (!token) return;
    try {
      const r = await fetch(apiBase + '/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ email: newEmail }),
      });
      if (!r.ok) {
        let message = 'Error adding contact';
        try {
          const data = await r.json();
          if (data?.message) message = Array.isArray(data.message) ? data.message.join(', ') : String(data.message);
        } catch (_) {
          try { message = await r.text(); } catch {} // fall back to default
        }
        showToast(message || 'Error adding contact');
        return;
      }
      setNewEmail('');
      await fetchContacts();
    } catch (err) {
      showToast((err as any)?.message || 'Error adding contact');
    }
  };

  if (loading) {
    return <section className="card" style={{ margin: '40px auto', maxWidth: 720 }}>Loading...</section>;
  }

  return (
      <section className="card" style={{ margin: '40px auto', maxWidth: 720, position: 'relative' }}>
          <h2>Account</h2>
            {email && <p style={{ marginTop: 8 }}>You are logged in as: <strong>{email}</strong></p>}
            <div style={{ marginTop: 16, display: 'flex', gap: 16, alignItems: 'center' }}>
                <button className="btn" onClick={logout}>Logout</button>
            </div>

            <hr style={{ margin: '24px 0' }} />

            <h3>Your contacts</h3>
            <form onSubmit={addContact} style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <input className="input" type="email" placeholder="Add contact email" value={newEmail} onChange={e => setNewEmail(e.target.value)} required />
                <button className="btn" type="submit">Add</button>
            </form>

            {toast && (
                <div
                    role="status"
                    aria-live="polite"
                    style={{
                        marginTop: 8,
                        padding: '10px 12px',
                        borderRadius: 6,
                        background: '#fde8e8',
                        border: '1px solid #f5c2c7',
                        color: '#b91c1c',
                        fontSize: 14,
                        boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
                        opacity: toastVisible ? 1 : 0,
                        transition: 'opacity 0.5s ease',
                    }}
                >
                    {toast}
                </div>
            )}
          <ul style={{ marginTop: 16 }}>
              {contacts.length === 0 && <li>No Contact Found.</li>}
              {contacts.map(c => (
                  <li key={c.id} style={{ padding: '6px 0', display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <button
                            className="btn"
                            style={{
                                background: '#fde8e8',
                                color: '#b91c1c',
                                border: 'none',
                                borderRadius: '50%',
                                width: 24,
                                height: 24,
                                fontWeight: 'bold',
                                cursor: 'pointer',
                                marginRight: 8,
                            }}
                            title="Remove Contact"
                            onClick={() => removeContact(c.id)}
                            aria-label="Remove Contact"
                        >
                            ×
                        </button>
                        {c.email}
                      </div>
                      <button className="btn" onClick={() => router.push(`/protected/chat/${c.id}`)}>Chat</button>
                  </li>
              ))}
          </ul>
        </section>
    );
}
