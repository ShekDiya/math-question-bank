import { db } from './db';
import { questions } from './schema';
import { like, count } from 'drizzle-orm';

/**
 * Generate the next question code for a given type.
 * Format: MCQ-0001, MCQ-0002, SUB-0001, SUB-0002, etc.
 */
export function generateQuestionCode(type) {
    const prefix = type === 'mcq' ? 'MCQ' : 'SUB';

    const result = db
        .select({ count: count() })
        .from(questions)
        .where(like(questions.code, `${prefix}-%`))
        .get();

    const nextNum = (result?.count || 0) + 1;
    return `${prefix}-${String(nextNum).padStart(4, '0')}`;
}
