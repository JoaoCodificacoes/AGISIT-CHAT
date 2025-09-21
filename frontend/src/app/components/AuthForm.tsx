'use client';
import { useState } from 'react';
import { api } from '../../lib/api';
import { LoginResponse } from '../../types';
import { useRouter } from 'next/navigation';

export default function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (mode === 'register') {
        await api('/auth/register', { method: 'POST', body: JSON.stringify({ email, password }) });
        router.push('/login');
      } else {
        const data = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }) as LoginResponse;
        localStorage.setItem('token', data.access_token);
        router.push('/protected');
      }
    } catch (e: any) {
      setMsg(e.message || 'Error');
    }
  };

  return (
    <form onSubmit={submit} className="form" style={{ maxWidth: 420 }}>
      <input className="input" type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
      <input className="input" type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
      <button className="btn" type="submit">{mode === 'register' ? 'Create account' : 'Sign in'}</button>
      {msg && <div className="message error">{msg}</div>}
    </form>
  );
}
