import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { questions } from '@/lib/schema';
import { eq } from 'drizzle-orm';
import { verifyAdmin } from '@/lib/auth';

// POST /api/questions/solutions - upload solutions (single or batch)
export async function POST(request) {
    try {
        const isAdmin = await verifyAdmin();
        if (!isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const { items } = await request.json();

        if (!items || !Array.isArray(items) || items.length === 0) {
            return NextResponse.json({ error: 'No solutions provided' }, { status: 400 });
        }

        const results = [];

        for (const item of items) {
            if (!item.code || !item.solution) {
                results.push({ code: item.code || 'UNKNOWN', status: 'skipped', error: 'Missing code or solution' });
                continue;
            }

            const question = db
                .select()
                .from(questions)
                .where(eq(questions.code, item.code.toUpperCase()))
                .get();

            if (!question) {
                results.push({ code: item.code, status: 'not_found', error: 'Question code not found' });
                continue;
            }

            db.update(questions)
                .set({
                    solution: item.solution,
                    solutionImageUrl: item.solutionImageUrl || null,
                    updatedAt: new Date().toISOString(),
                })
                .where(eq(questions.id, question.id))
                .run();

            results.push({ code: item.code, status: 'updated', questionId: question.id });
        }

        return NextResponse.json({
            total: results.length,
            updated: results.filter(r => r.status === 'updated').length,
            notFound: results.filter(r => r.status === 'not_found').length,
            results,
        });
    } catch (err) {
        console.error('POST /api/questions/solutions error:', err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
