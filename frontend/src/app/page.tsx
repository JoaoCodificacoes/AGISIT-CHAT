'use client';

import { useState } from 'react';
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import AuthForm from "@/components/AuthForm";

export default function Home() {
    const [isRegisterOpen, setRegisterOpen] = useState(false);
    const [isLoginOpen, setLoginOpen] = useState(false);

    const handleRegisterSuccess = () => {
        setRegisterOpen(false);
        setLoginOpen(true);
    };

    return (
        <main className="container mx-auto py-16">
            <section className="text-center" aria-labelledby="hero-title">
                <h1
                    id="hero-title"
                    className="text-4xl md:text-6xl font-extrabold tracking-tight text-foreground"
                >
                    AGISIT CHAT
                </h1>
                <p className="mt-4 max-w-2xl mx-auto text-lg text-muted-foreground">
                    The ultimate chat app for your needs.
                </p>

                <div className="mt-8 flex justify-center gap-4">
                    {/* Create Account Dialog */}
                    <Dialog open={isRegisterOpen} onOpenChange={setRegisterOpen}>
                        <DialogTrigger asChild>
                            <Button size="lg">Create Account</Button>
                        </DialogTrigger>
                        <DialogContent className="w-[90vw] max-w-[425px]">
                            <DialogHeader>
                                <DialogTitle>Create Your Account</DialogTitle>
                                <DialogDescription>
                                    Start your journey with us. It only takes a minute.
                                </DialogDescription>
                            </DialogHeader>
                            <AuthForm
                                mode="register"
                                onRegisterSuccess={handleRegisterSuccess}
                            />
                        </DialogContent>
                    </Dialog>

                    {/* Sign In Dialog */}
                    <Dialog open={isLoginOpen} onOpenChange={setLoginOpen}>
                        <DialogTrigger asChild>
                            <Button size="lg" variant="outline">
                                Sign In
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="w-[90vw] max-w-[425px]">
                            <DialogHeader>
                                <DialogTitle>Sign In</DialogTitle>
                                <DialogDescription>
                                    Welcome back! Please enter your credentials.
                                </DialogDescription>
                            </DialogHeader>
                            <AuthForm mode="login" />
                        </DialogContent>
                    </Dialog>
                </div>
            </section>
        </main>
    );
}
