'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import QuestionCard from '@/components/QuestionCard';
import TopicFilter from '@/components/TopicFilter';
import SearchBar from '@/components/SearchBar';
import InstructorCard from '@/components/InstructorCard';

function PracticeContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const [questions, setQuestions] = useState([]);
    const [topics, setTopics] = useState([]);
    const [instructor, setInstructor] = useState(null);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [loading, setLoading] = useState(true);

    const page = parseInt(searchParams.get('page') || '1');
    const q = searchParams.get('q') || '';
    const type = searchParams.get('type') || '';
    const topic = searchParams.get('topic') || '';
    const difficulty = searchParams.get('difficulty') || '';

    useEffect(() => {
        fetchQuestions();
        fetchTopics();
        fetchInstructor();
    }, [page, q, type, topic, difficulty]);

    const fetchQuestions = async () => {
        setLoading(true);
        const params = new URLSearchParams();
        if (q) params.set('q', q);
        if (type) params.set('type', type);
        if (topic) params.set('topic', topic);
        if (difficulty) params.set('difficulty', difficulty);
        params.set('page', page);

        const res = await fetch(`/api/questions?${params.toString()}`);
        const data = await res.json();
        setQuestions(data.questions || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 0);
        setLoading(false);
    };

    const fetchTopics = async () => {
        const res = await fetch('/api/topics');
        const data = await res.json();
        setTopics(data.topics || []);
    };

    const fetchInstructor = async () => {
        const res = await fetch('/api/profile');
        const data = await res.json();
        setInstructor(data.profile);
    };

    const goToPage = (p) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set('page', p);
        router.push(`/practice?${params.toString()}`);
    };

    return (
        <>
            <Navbar />
            <div className="page-container">
                <div className="page-header">
                    <h1 className="page-title">Practice Questions</h1>
                    <p className="page-subtitle">{total} question{total !== 1 ? 's' : ''} available</p>
                </div>

                <SearchBar basePath="/practice" />

                <div className="practice-layout">
                    <div>
                        <TopicFilter topics={topics} basePath="/practice" />
                        <InstructorCard instructor={instructor} />
                    </div>

                    <div>
                        {loading ? (
                            <div className="loading">
                                <span className="loading-spinner">∞</span>
                            </div>
                        ) : questions.length === 0 ? (
                            <div className="empty-state">
                                <div className="empty-state-icon">∅</div>
                                <p className="empty-state-text">No questions found</p>
                                <p className="empty-state-subtext">Try adjusting your filters or search term</p>
                            </div>
                        ) : (
                            <>
                                {questions.map(q => (
                                    <QuestionCard key={q.id} question={q} />
                                ))}

                                {totalPages > 1 && (
                                    <div className="pagination">
                                        <button
                                            className="pagination-btn"
                                            disabled={page <= 1}
                                            onClick={() => goToPage(page - 1)}
                                        >← Prev</button>
                                        {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                                            <button
                                                key={p}
                                                className={`pagination-btn ${p === page ? 'active' : ''}`}
                                                onClick={() => goToPage(p)}
                                            >{p}</button>
                                        ))}
                                        <button
                                            className="pagination-btn"
                                            disabled={page >= totalPages}
                                            onClick={() => goToPage(page + 1)}
                                        >Next →</button>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

export default function PracticePage() {
    return (
        <Suspense fallback={<div className="loading"><span className="loading-spinner">∞</span></div>}>
            <PracticeContent />
        </Suspense>
    );
}
