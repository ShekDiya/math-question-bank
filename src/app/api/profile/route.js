import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { instructorProfile } from '@/lib/schema';
import { eq } from 'drizzle-orm';
import { verifyAdmin } from '@/lib/auth';

// GET /api/profile
export async function GET() {
    try {
        const profile = db.select().from(instructorProfile).where(eq(instructorProfile.id, 1)).get();
        return NextResponse.json({ profile: profile || null });
    } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}

// PUT /api/profile
export async function PUT(request) {
    try {
        const isAdmin = await verifyAdmin();
        if (!isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const { name, title, bio, email, imageUrl } = await request.json();

        const updates = {};
        if (name !== undefined) updates.name = name;
        if (title !== undefined) updates.title = title;
        if (bio !== undefined) updates.bio = bio;
        if (email !== undefined) updates.email = email;
        if (imageUrl !== undefined) updates.imageUrl = imageUrl;
        updates.updatedAt = new Date().toISOString();

        db.update(instructorProfile).set(updates).where(eq(instructorProfile.id, 1)).run();

        const updated = db.select().from(instructorProfile).where(eq(instructorProfile.id, 1)).get();
        return NextResponse.json({ profile: updated });
    } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
