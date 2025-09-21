'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function ProtectedPage() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { router.replace('/login'); return; }
    fetch((process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:3001') + '/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    }).then(async r => {
      if (!r.ok) throw new Error(await r.text());
      return r.json();
    }).then((data) => {
      setEmail(data.email || null);
    }).catch(() => {
      localStorage.removeItem('token');
      router.replace('/login');
    }).finally(() => setLoading(false));
  }, [router]);

  const logout = () => {
    localStorage.removeItem('token');
    router.replace('/');
  };

  if (loading) {
    return <section className="card" style={{ margin: '40px auto', maxWidth: 520 }}>Loading...</section>;
  }

  return (
    <section className="card" style={{ margin: '40px auto', maxWidth: 520 }}>
      <h2>Account</h2>
      {email && <p style={{ marginTop: 8 }}>You are logged in as: <strong>{email}</strong></p>}
      <div style={{ marginTop: 16 }}>
        <button className="btn" onClick={logout}>Logout</button>
      </div>
    </section>
  );
}
