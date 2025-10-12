'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DialogFooter } from "@/components/ui/dialog";
import { authApi } from "@/lib/api";
import { LoginResponse } from "@/types";

export default function AuthForm({
                                     mode,
                                     onRegisterSuccess
                                 }: {
    mode: 'login' | 'register';
    onRegisterSuccess?: () => void;
}) {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [msg, setMsg] = useState<string | null>(null);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setMsg(null);

        try {
            if (mode === 'register') {
                await authApi.register(email, password);
                if (onRegisterSuccess) {
                    onRegisterSuccess();
                }
            } else {
                const data = (await authApi.login(email, password)) as LoginResponse;
                sessionStorage.setItem('token', data.access_token);
                router.push('/protected');
            }
        } catch (e: any) {
            setMsg(e.message || 'An error occurred');
        }
    };

    return (
        <form onSubmit={submit}>
            <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="email" className="text-right">
                        Email
                    </Label>
                    <Input
                        id="email"
                        type="email"
                        placeholder="you@example.com"
                        className="col-span-3"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        required
                    />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="password" className="text-right">
                        Password
                    </Label>
                    <Input
                        id="password"
                        type="password"
                        className="col-span-3"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        required
                    />
                </div>
            </div>
            <DialogFooter>
                <Button type="submit">
                    {mode === 'register' ? 'Create Account' : 'Sign In'}
                </Button>
            </DialogFooter>
            {msg && <p className="text-sm text-red-500 mt-2 text-center">{msg}</p>}
        </form>
    );
}