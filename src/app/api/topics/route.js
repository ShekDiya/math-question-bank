import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { topics } from '@/lib/schema';
import { eq, isNull, sql } from 'drizzle-orm';
import { verifyAdmin } from '@/lib/auth';

// GET /api/topics - list all topics
export async function GET() {
    try {
        const allTopics = db.select().from(topics).all();
        return NextResponse.json({ topics: allTopics });
    } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}

// POST /api/topics - create a topic
export async function POST(request) {
    try {
        const isAdmin = await verifyAdmin();
        if (!isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const { name, parentId } = await request.json();
        if (!name) return NextResponse.json({ error: 'Name required' }, { status: 400 });

        const result = db.insert(topics).values({
            name,
            parentId: parentId || null,
        }).returning().get();

        return NextResponse.json({ topic: result });
    } catch (err) {
        if (err.message?.includes('UNIQUE')) {
            return NextResponse.json({ error: 'Topic already exists' }, { status: 409 });
        }
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}

// DELETE /api/topics
export async function DELETE(request) {
    try {
        const isAdmin = await verifyAdmin();
        if (!isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const { id } = await request.json();
        db.delete(topics).where(eq(topics.id, id)).run();
        return NextResponse.json({ success: true });
    } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
