import Link from 'next/link';
import { redirect } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { verifyAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { questions, reports } from '@/lib/schema';
import { sql, eq } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export default async function AdminDashboard() {
    const isAdmin = await verifyAdmin();
    if (!isAdmin) redirect('/admin/login');

    const totalQ = db.select({ count: sql`count(*)` }).from(questions).get()?.count || 0;
    const mcqCount = db.select({ count: sql`count(*)` }).from(questions).where(eq(questions.type, 'mcq')).get()?.count || 0;
    const subCount = db.select({ count: sql`count(*)` }).from(questions).where(eq(questions.type, 'subjective')).get()?.count || 0;
    const pendingReports = db.select({ count: sql`count(*)` }).from(reports).where(eq(reports.status, 'pending')).get()?.count || 0;
    const noSolution = db.select({ count: sql`count(*)` }).from(questions).where(sql`(solution IS NULL OR solution = '')`).get()?.count || 0;

    return (
        <>
            <Navbar isAdmin />
            <div className="page-container">
                <div className="page-header">
                    <h1 className="page-title">Admin Dashboard</h1>
                    <p className="page-subtitle">Manage your question bank</p>
                </div>

                <div className="stats-grid">
                    <div className="stat-card">
                        <div className="stat-value">{totalQ}</div>
                        <div className="stat-label">Total Questions</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-value">{mcqCount}</div>
                        <div className="stat-label">MCQ Questions</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-value">{subCount}</div>
                        <div className="stat-label">Subjective</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-value" style={{ color: pendingReports > 0 ? 'var(--color-error)' : 'inherit' }}>
                            {pendingReports}
                        </div>
                        <div className="stat-label">Pending Reports</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-value" style={{ color: noSolution > 0 ? 'var(--color-accent)' : 'inherit' }}>
                            {noSolution}
                        </div>
                        <div className="stat-label">Without Solution</div>
                    </div>
                </div>

                <h2 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.75rem' }}>Quick Actions</h2>
                <div className="quick-actions">
                    <Link href="/admin/questions/new" className="quick-action-card">
                        <span className="quick-action-icon">+</span>
                        <span className="quick-action-label">Add Question</span>
                        <span className="quick-action-desc">Create a single question with live preview</span>
                    </Link>
                    <Link href="/admin/questions/batch" className="quick-action-card quick-action-indigo">
                        <span className="quick-action-icon">📥</span>
                        <span className="quick-action-label">Import Questions</span>
                        <span className="quick-action-desc">Batch import from AI-generated output</span>
                    </Link>
                    <Link href="/admin/questions/solutions" className="quick-action-card quick-action-green">
                        <span className="quick-action-icon">📝</span>
                        <span className="quick-action-label">Add Solutions</span>
                        <span className="quick-action-desc">Upload solutions by question code</span>
                    </Link>
                    <Link href="/admin/questions" className="quick-action-card">
                        <span className="quick-action-icon">📋</span>
                        <span className="quick-action-label">All Questions</span>
                        <span className="quick-action-desc">Browse, search, and manage questions</span>
                    </Link>
                    <Link href="/admin/topics" className="quick-action-card">
                        <span className="quick-action-icon">🏷️</span>
                        <span className="quick-action-label">Manage Topics</span>
                        <span className="quick-action-desc">Create and organize topics</span>
                    </Link>
                    <Link href="/admin/profile" className="quick-action-card">
                        <span className="quick-action-icon">👤</span>
                        <span className="quick-action-label">Edit Profile</span>
                        <span className="quick-action-desc">Update instructor info</span>
                    </Link>
                </div>
            </div>
        </>
    );
}
