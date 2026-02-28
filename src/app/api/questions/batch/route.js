import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { questions, questionTopics } from '@/lib/schema';
import { generateQuestionCode } from '@/lib/questionCode';
import { verifyAdmin } from '@/lib/auth';

// POST /api/questions/batch - batch import questions
export async function POST(request) {
    try {
        const isAdmin = await verifyAdmin();
        if (!isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const { items, topicIds } = await request.json();

        if (!items || !Array.isArray(items) || items.length === 0) {
            return NextResponse.json({ error: 'No items provided' }, { status: 400 });
        }

        const results = [];

        for (const item of items) {
            if (!item.content) continue;

            const code = generateQuestionCode(item.type || 'subjective');

            const result = db.insert(questions).values({
                code,
                type: item.type || 'subjective',
                content: item.content,
                solution: item.solution || null,
                difficulty: item.difficulty || null,
                source: item.source || null,
            }).returning().get();

            // Link topics
            const tids = item.topicIds || topicIds || [];
            for (const tid of tids) {
                db.insert(questionTopics).values({
                    questionId: result.id,
                    topicId: tid,
                }).run();
            }

            results.push({ ...result, code });
        }

        return NextResponse.json({ imported: results.length, questions: results });
    } catch (err) {
        console.error('POST /api/questions/batch error:', err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
