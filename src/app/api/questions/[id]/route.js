import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { questions, questionTopics } from '@/lib/schema';
import { eq } from 'drizzle-orm';
import { verifyAdmin } from '@/lib/auth';

// GET /api/questions/[id]
export async function GET(request, { params }) {
    try {
        const { id } = await params;
        const question = db.select().from(questions).where(eq(questions.id, parseInt(id))).get();

        if (!question) {
            return NextResponse.json({ error: 'Not found' }, { status: 404 });
        }

        return NextResponse.json({ question });
    } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}

// PUT /api/questions/[id]
export async function PUT(request, { params }) {
    try {
        const isAdmin = await verifyAdmin();
        if (!isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const { id } = await params;
        const body = await request.json();
        const { content, solution, type, difficulty, source, topicIds, imageUrl, solutionImageUrl } = body;

        const updates = {};
        if (content !== undefined) updates.content = content;
        if (solution !== undefined) updates.solution = solution;
        if (type !== undefined) updates.type = type;
        if (difficulty !== undefined) updates.difficulty = difficulty;
        if (source !== undefined) updates.source = source;
        if (imageUrl !== undefined) updates.imageUrl = imageUrl;
        if (solutionImageUrl !== undefined) updates.solutionImageUrl = solutionImageUrl;
        updates.updatedAt = new Date().toISOString();

        db.update(questions).set(updates).where(eq(questions.id, parseInt(id))).run();

        // Update topics if provided
        if (topicIds) {
            db.delete(questionTopics).where(eq(questionTopics.questionId, parseInt(id))).run();
            for (const tid of topicIds) {
                db.insert(questionTopics).values({ questionId: parseInt(id), topicId: tid }).run();
            }
        }

        const updated = db.select().from(questions).where(eq(questions.id, parseInt(id))).get();
        return NextResponse.json({ question: updated });
    } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}

// DELETE /api/questions/[id]
export async function DELETE(request, { params }) {
    try {
        const isAdmin = await verifyAdmin();
        if (!isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const { id } = await params;
        db.delete(questions).where(eq(questions.id, parseInt(id))).run();
        return NextResponse.json({ success: true });
    } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
