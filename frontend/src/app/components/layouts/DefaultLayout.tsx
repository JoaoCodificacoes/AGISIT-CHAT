"use client";
import React from "react";
import { NavButton, NavButtonProps } from "./NavButton";


export default function DefaultLayout({ navButtons = [], children }:
        { navButtons?: NavButtonProps[], children: React.ReactNode})
{
    return (
        <html lang="en">
        <body>
        <div className="app">
            <header className="site-header">
                <div className="inner">
                    <div className="brand">
                        <a href="/">AGISIT Chat</a>
                    </div>

                    <nav className="nav">
                        {navButtons.map((btn) => (
                            <NavButton key={btn.href} href={btn.href} label={btn.label} />
                        ))}
                    </nav>
                </div>
            </header>

            <main className="container">{children}</main>

            <footer className="site-footer">
                <div>© {new Date().getFullYear()} AGISIT G28</div>
            </footer>
        </div>
        </body>
        </html>
    );
}
