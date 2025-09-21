import React from "react";
import "./globals.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="app">
          <header className="site-header">
            <div className="inner">
              <div className="brand"><a href="/">AGISIT Chat</a></div>
              <nav className="nav">
                <a href="/">Home</a>
                <a href="/register">Register</a>
                <a href="/login">Login</a>
              </nav>
            </div>
          </header>
          <main className="container">
            {children}
          </main>
          <footer className="site-footer">
            <div>© {new Date().getFullYear()} AGISIT G28</div>
          </footer>
        </div>
      </body>
    </html>
  );
}
