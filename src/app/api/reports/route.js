import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { reports } from '@/lib/schema';
import { eq, desc } from 'drizzle-orm';
import { verifyAdmin } from '@/lib/auth';

// GET /api/reports - list reports (admin only)
export async function GET() {
    try {
        const isAdmin = await verifyAdmin();
        if (!isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const allReports = db.select().from(reports).orderBy(desc(reports.createdAt)).all();
        return NextResponse.json({ reports: allReports });
    } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}

// POST /api/reports - create a report (any user)
export async function POST(request) {
    try {
        const { questionId, type, description } = await request.json();

        if (!questionId || !type) {
            return NextResponse.json({ error: 'questionId and type required' }, { status: 400 });
        }

        const result = db.insert(reports).values({
            questionId,
            type,
            description: description || null,
        }).returning().get();

        return NextResponse.json({ report: result });
    } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}

// PUT /api/reports - update report status (admin only)
export async function PUT(request) {
    try {
        const isAdmin = await verifyAdmin();
        if (!isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const { id, status } = await request.json();
        db.update(reports).set({ status }).where(eq(reports.id, id)).run();
        return NextResponse.json({ success: true });
    } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
