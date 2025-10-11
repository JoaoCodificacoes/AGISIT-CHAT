import React from "react";

export function LoadingComponent({ message = "A carregar..." }: { message?: string }) {
    return (
        <section
            className="card account-page-section"
            style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                minHeight: 300,
            }}
        >
            <div
                className="spinner"
                style={{
                    width: 48,
                    height: 48,
                    border: "6px solid #eee",
                    borderTop: "6px solid #0070f3",
                    borderRadius: "50%",
                    animation: "spin 1s linear infinite",
                }}
            />
            <p style={{ marginTop: 16 }}>{message}</p>
            <style>{`
                @keyframes spin {
                    0% { transform: rotate(0deg);}
                    100% { transform: rotate(360deg);}
                }
            `}</style>
        </section>
    );
}
