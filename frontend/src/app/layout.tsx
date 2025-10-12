import React from "react";
import "./globals.css";
import { NavButton } from "./components/layouts/NavButton";
import DefaultLayout from "./components/layouts/DefaultLayout";

export default function RootLayout({ children }: { children: React.ReactNode }) {
    const rootNavButtons = [
        {href: "/", label: "Home" },
        {href: "/register", label: "Register" },
        {href: "/login", label: "Login" },
    ]

    return <DefaultLayout navButtons={rootNavButtons}>{children}</DefaultLayout>
}