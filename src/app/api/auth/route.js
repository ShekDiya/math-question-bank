import { NextResponse } from 'next/server';
import { getAdminPassword, SESSION_TOKEN } from '@/lib/auth';

export async function POST(request) {
    try {
        const { password } = await request.json();

        if (password === getAdminPassword()) {
            const response = NextResponse.json({ success: true });
            response.cookies.set(SESSION_TOKEN, password, {
                httpOnly: true,
                sameSite: 'lax',
                path: '/',
                maxAge: 60 * 60 * 24 * 7, // 7 days
            });
            return response;
        }

        return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
    } catch {
        return NextResponse.json({ error: 'Server error' }, { status: 500 });
    }
}

export async function DELETE() {
    const response = NextResponse.json({ success: true });
    response.cookies.delete(SESSION_TOKEN);
    return response;
}
