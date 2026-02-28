import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { db } from '@/lib/db';
import { questions } from '@/lib/schema';
import { sql, eq } from 'drizzle-orm';

export default function Home() {
  const totalQ = db.select({ count: sql`count(*)` }).from(questions).get()?.count || 0;
  const mcqCount = db.select({ count: sql`count(*)` }).from(questions).where(eq(questions.type, 'mcq')).get()?.count || 0;
  const subCount = db.select({ count: sql`count(*)` }).from(questions).where(eq(questions.type, 'subjective')).get()?.count || 0;

  return (
    <>
      <Navbar />
      <main>
        <section className="hero">
          <div className="hero-badge">
            <span>∑</span> Mathematics Question Bank
          </div>
          <h1 className="hero-title">
            Master Mathematics,<br />
            One <span className="accent">Question</span> at a Time
          </h1>
          <p className="hero-subtitle">
            A curated library of MCQ and subjective mathematics questions, organized by topics.
            Practice, learn, and strengthen your mathematical foundation.
          </p>
          <div className="hero-actions">
            <Link href="/practice" className="btn btn-accent" style={{ padding: '0.7rem 1.8rem', fontSize: '0.95rem' }}>
              Start Practicing →
            </Link>
            <Link href="/admin/login" className="btn btn-outline" style={{ padding: '0.7rem 1.4rem', fontSize: '0.95rem' }}>
              Admin Panel
            </Link>
          </div>

          {totalQ > 0 && (
            <div className="hero-stats">
              <div className="hero-stat">
                <div className="hero-stat-value">{totalQ}</div>
                <div className="hero-stat-label">Total Questions</div>
              </div>
              <div className="hero-stat">
                <div className="hero-stat-value">{mcqCount}</div>
                <div className="hero-stat-label">MCQ Questions</div>
              </div>
              <div className="hero-stat">
                <div className="hero-stat-value">{subCount}</div>
                <div className="hero-stat-label">Subjective</div>
              </div>
            </div>
          )}
        </section>
      </main>
    </>
  );
}
