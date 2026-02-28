'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Navbar({ isAdmin = false }) {
    const pathname = usePathname();

    return (
        <nav className="navbar">
            <Link href="/" className="navbar-brand">
                <span className="navbar-logo">
                    <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
                        <rect width="32" height="32" rx="8" fill="var(--color-primary)" />
                        <text x="16" y="22" textAnchor="middle" fill="var(--color-accent)" fontFamily="serif" fontSize="18" fontWeight="bold">∑</text>
                    </svg>
                </span>
                <span className="navbar-title">MathBank</span>
            </Link>

            <div className="navbar-links">
                <Link href="/practice" className={`navbar-link ${pathname.startsWith('/practice') ? 'active' : ''}`}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                    </svg>
                    Practice
                </Link>
                {isAdmin ? (
                    <>
                        <Link href="/admin" className={`navbar-link ${pathname === '/admin' ? 'active' : ''}`}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <rect x="3" y="3" width="7" height="7" />
                                <rect x="14" y="3" width="7" height="7" />
                                <rect x="14" y="14" width="7" height="7" />
                                <rect x="3" y="14" width="7" height="7" />
                            </svg>
                            Dashboard
                        </Link>
                        <Link href="/admin/questions" className={`navbar-link ${pathname.startsWith('/admin/questions') ? 'active' : ''}`}>
                            Questions
                        </Link>
                        <Link href="/admin/topics" className={`navbar-link ${pathname.startsWith('/admin/topics') ? 'active' : ''}`}>
                            Topics
                        </Link>
                    </>
                ) : (
                    <Link href="/admin/login" className="navbar-link navbar-admin-link">
                        Admin
                    </Link>
                )}
            </div>
        </nav>
    );
}
