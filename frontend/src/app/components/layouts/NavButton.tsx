"use client";

export interface NavButtonProps {
    label: string;
    href?: string;
    onClick?: () => void;
}

export function NavButton({ label, href, onClick }: NavButtonProps) {
    if (href) {
        return (
            <a
                href={href}
                className="nav-button"
            >
                {label}
            </a>
        );
    }
    return (
        <button
            className="nav-button"
            onClick={onClick}
            type="button"
        >
            {label}
        </button>
    );
}

