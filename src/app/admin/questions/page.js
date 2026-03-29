'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import QuestionCard from '@/components/QuestionCard';
import SearchBar from '@/components/SearchBar';

function QuestionsListContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const [questions, setQuestions] = useState([]);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [loading, setLoading] = useState(true);

    const page = parseInt(searchParams.get('page') || '1');
    const q = searchParams.get('q') || '';
    const hasSolution = searchParams.get('hasSolution') || '';

    useEffect(() => {
        fetchQuestions();
    }, [page, q, hasSolution]);

    const fetchQuestions = async () => {
        setLoading(true);
        const params = new URLSearchParams();
        if (q) params.set('q', q);
        if (hasSolution) params.set('hasSolution', hasSolution);
        params.set('page', page);

        const res = await fetch(`/api/questions?${params.toString()}`);
        const data = await res.json();
        setQuestions(data.questions || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 0);
        setLoading(false);
    };

    const handleDelete = async (id) => {
        await fetch(`/api/questions/${id}`, { method: 'DELETE' });
        fetchQuestions();
    };

    const goToPage = (p) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set('page', p);
        router.push(`/admin/questions?${params.toString()}`);
    };

    const toggleFilter = (key, value) => {
        const params = new URLSearchParams(searchParams.toString());
        if (params.get(key) === value) {
            params.delete(key);
        } else {
            params.set(key, value);
        }
        params.delete('page');
        router.push(`/admin/questions?${params.toString()}`);
    };

    return (
        <>
            <Navbar isAdmin />
            <div className="page-container">
                {/* Breadcrumbs */}
                <div className="breadcrumbs">
                    <a href="/admin">Admin</a>
                    <span className="breadcrumb-sep">›</span>
                    <span className="breadcrumb-current">All Questions</span>
                </div>

                <div className="page-header">
                    <h1 className="page-title">All Questions</h1>
                    <p className="page-subtitle">{total} question{total !== 1 ? 's' : ''}</p>
                </div>

                <SearchBar basePath="/admin/questions" />

                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                    <button
                        className={`filter-chip ${hasSolution === 'no' ? 'active' : ''}`}
                        onClick={() => toggleFilter('hasSolution', 'no')}
                    >Without Solution</button>
                    <button
                        className={`filter-chip ${hasSolution === 'yes' ? 'active' : ''}`}
                        onClick={() => toggleFilter('hasSolution', 'yes')}
                    >With Solution</button>
                </div>

                {loading ? (
                    <div className="loading"><span className="loading-spinner">∞</span></div>
                ) : questions.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-state-icon">∅</div>
                        <p className="empty-state-text">No questions found</p>
                    </div>
                ) : (
                    <>
                        {questions.map(q => (
                            <QuestionCard key={q.id} question={q} isAdmin showSolution onDelete={handleDelete} />
                        ))}

                        {totalPages > 1 && (
                            <div className="pagination">
                                <button className="pagination-btn" disabled={page <= 1} onClick={() => goToPage(page - 1)}>← Prev</button>
                                {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                                    <button key={p} className={`pagination-btn ${p === page ? 'active' : ''}`} onClick={() => goToPage(p)}>{p}</button>
                                ))}
                                <button className="pagination-btn" disabled={page >= totalPages} onClick={() => goToPage(page + 1)}>Next →</button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </>
    );
}

export default function AdminQuestionsList() {
    return (
        <Suspense fallback={<div className="loading"><span className="loading-spinner">∞</span></div>}>
            <QuestionsListContent />
        </Suspense>
    );
}
