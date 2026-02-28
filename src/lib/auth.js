import { cookies } from 'next/headers';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const SESSION_TOKEN = 'math-admin-session';

export async function verifyAdmin() {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_TOKEN);
    return token?.value === ADMIN_PASSWORD;
}

export function getAdminPassword() {
    return ADMIN_PASSWORD;
}

export { SESSION_TOKEN };
