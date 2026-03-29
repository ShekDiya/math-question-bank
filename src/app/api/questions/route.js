import { NextResponse } from 'next/server';
import { db, computeContentHash } from '@/lib/db';
import { questions, questionTopics, topics } from '@/lib/schema';
import { generateQuestionCode } from '@/lib/questionCode';
import { eq, like, or, desc, and, inArray, sql } from 'drizzle-orm';
import { verifyAdmin } from '@/lib/auth';

// GET /api/questions - list all questions with filters
export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url);
        const q = searchParams.get('q') || '';
        const type = searchParams.get('type') || '';
        const topicId = searchParams.get('topic') || '';
        const difficulty = searchParams.get('difficulty') || '';
        const hasSolution = searchParams.get('hasSolution') || '';
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');
        const offset = (page - 1) * limit;

        // Build conditions
        const conditions = [];

        if (q) {
            conditions.push(
                or(
                    like(questions.content, `%${q}%`),
                    like(questions.code, `%${q}%`),
                    like(questions.solution, `%${q}%`),
                    like(questions.source, `%${q}%`)
                )
            );
        }

        if (type) {
            conditions.push(eq(questions.type, type));
        }

        if (difficulty) {
            conditions.push(eq(questions.difficulty, difficulty));
        }

        if (hasSolution === 'yes') {
            conditions.push(sql`${questions.solution} IS NOT NULL AND ${questions.solution} != ''`);
        } else if (hasSolution === 'no') {
            conditions.push(sql`(${questions.solution} IS NULL OR ${questions.solution} = '')`);
        }

        // If filtering by topic, get question IDs first
        let questionIds = null;
        if (topicId) {
            const topicLinks = db
                .select({ questionId: questionTopics.questionId })
                .from(questionTopics)
                .where(eq(questionTopics.topicId, parseInt(topicId)))
                .all();
            questionIds = topicLinks.map(t => t.questionId);

            if (questionIds.length === 0) {
                return NextResponse.json({ questions: [], total: 0, page, totalPages: 0 });
            }
            conditions.push(inArray(questions.id, questionIds));
        }

        const where = conditions.length > 0 ? and(...conditions) : undefined;

        // Count total
        const totalResult = db
            .select({ count: sql`count(*)` })
            .from(questions)
            .where(where)
            .get();
        const total = totalResult?.count || 0;

        // Fetch questions
        const questionList = db
            .select()
            .from(questions)
            .where(where)
            .orderBy(desc(questions.createdAt))
            .limit(limit)
            .offset(offset)
            .all();

        // Attach topics to each question
        const enriched = questionList.map(q => {
            const topicLinks = db
                .select({ topicId: questionTopics.topicId })
                .from(questionTopics)
                .where(eq(questionTopics.questionId, q.id))
                .all();

            const qTopics = topicLinks.length > 0
                ? db
                    .select()
                    .from(topics)
                    .where(inArray(topics.id, topicLinks.map(t => t.topicId)))
                    .all()
                : [];

            return { ...q, topics: qTopics };
        });

        return NextResponse.json({
            questions: enriched,
            total,
            page,
            totalPages: Math.ceil(total / limit),
        });
    } catch (err) {
        console.error('GET /api/questions error:', err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}

// POST /api/questions - create a new question
export async function POST(request) {
    try {
        const isAdmin = await verifyAdmin();
        if (!isAdmin) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        const { type, content, solution, difficulty, source, topicIds, imageUrl } = body;

        if (!type || !content) {
            return NextResponse.json({ error: 'Type and content are required' }, { status: 400 });
        }

        // Check for duplicates using content hash
        const hash = computeContentHash(content);
        const existing = db
            .select({ id: questions.id, code: questions.code })
            .from(questions)
            .where(eq(questions.contentHash, hash))
            .get();

        if (existing) {
            return NextResponse.json({
                error: `Duplicate detected — this question already exists as ${existing.code}`,
                duplicate: true,
                existingCode: existing.code,
            }, { status: 409 });
        }

        const code = generateQuestionCode(type);

        const result = db.insert(questions).values({
            code,
            type,
            content,
            contentHash: hash,
            solution: solution || null,
            difficulty: difficulty || null,
            source: source || null,
            imageUrl: imageUrl || null,
        }).returning().get();

        // Link topics
        if (topicIds && topicIds.length > 0) {
            for (const tid of topicIds) {
                db.insert(questionTopics).values({
                    questionId: result.id,
                    topicId: tid,
                }).run();
            }
        }

        return NextResponse.json({ question: result, code });
    } catch (err) {
        console.error('POST /api/questions error:', err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
