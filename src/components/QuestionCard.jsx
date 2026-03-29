'use client';

import { useState, useRef, useEffect } from 'react';
import MathRenderer from './MathRenderer';

export default function QuestionCard({ question, showSolution = false, isAdmin = false, onDelete }) {
    const [solutionVisible, setSolutionVisible] = useState(showSolution);
    const [reportOpen, setReportOpen] = useState(false);
    const [reportType, setReportType] = useState('incorrect');
    const [reportDesc, setReportDesc] = useState('');
    const [reportSubmitted, setReportSubmitted] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const [showSource, setShowSource] = useState(false);
    const menuRef = useRef(null);

    // Close menu on outside click
    useEffect(() => {
        const handleClick = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, []);

    const handleReport = async () => {
        try {
            await fetch('/api/reports', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    questionId: question.id,
                    type: reportType,
                    description: reportDesc,
                }),
            });
            setReportSubmitted(true);
            setTimeout(() => {
                setReportOpen(false);
                setReportSubmitted(false);
                setReportDesc('');
            }, 2000);
        } catch (err) {
            console.error('Failed to submit report:', err);
        }
    };

    const handleDelete = () => {
        setMenuOpen(false);
        if (confirm('Delete this question? This cannot be undone.')) {
            onDelete?.(question.id);
        }
    };

    return (
        <div className="question-card">
            <div className="question-card-header">
                <div className="question-card-badges">
                    <span className={`badge badge-type badge-${question.type}`}>
                        {question.type === 'mcq' ? 'MCQ' : 'Subjective'}
                    </span>
                    <span className="question-code">{question.code}</span>
                    {question.topics?.map(t => (
                        <span key={t.id} className="badge badge-topic">{t.name}</span>
                    ))}
                    {question.difficulty && (
                        <span className={`badge badge-difficulty badge-${question.difficulty}`}>
                            {question.difficulty}
                        </span>
                    )}
                </div>

                {/* Admin action menu */}
                {isAdmin && (
                    <div className="action-menu-wrapper" ref={menuRef}>
                        <button
                            className="action-menu-trigger"
                            onClick={() => setMenuOpen(!menuOpen)}
                            title="Actions"
                        >
                            ⋮
                        </button>
                        {menuOpen && (
                            <div className="action-menu-dropdown">
                                <a href={`/admin/questions/${question.id}/edit`} className="action-menu-item">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                                    </svg>
                                    Edit
                                </a>
                                <button className="action-menu-item" onClick={() => { setShowSource(!showSource); setMenuOpen(false); }}>
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <polyline points="16 18 22 12 16 6" />
                                        <polyline points="8 6 2 12 8 18" />
                                    </svg>
                                    {showSource ? 'Hide Source' : 'View Source'}
                                </button>
                                <button className="action-menu-item action-menu-danger" onClick={handleDelete}>
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <polyline points="3 6 5 6 21 6" />
                                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                    </svg>
                                    Delete
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Raw LaTeX source view (admin toggle) */}
            {showSource && (
                <div className="source-view">
                    <div className="source-view-label">Raw LaTeX Source</div>
                    <pre className="source-view-code">{question.content}</pre>
                    {question.solution && (
                        <>
                            <div className="source-view-label" style={{ marginTop: '0.5rem' }}>Solution Source</div>
                            <pre className="source-view-code">{question.solution}</pre>
                        </>
                    )}
                </div>
            )}

            <div className="question-card-content">
                <MathRenderer content={question.content} imageUrl={question.imageUrl} />
            </div>

            <div className="question-card-footer">
                <div className="question-card-actions">
                    {question.solution || question.solutionImageUrl ? (
                        <button
                            className="btn btn-solution"
                            onClick={() => setSolutionVisible(!solutionVisible)}
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                <circle cx="12" cy="12" r="3" />
                            </svg>
                            {solutionVisible ? 'Hide Solution' : 'Show Solution'}
                        </button>
                    ) : (
                        <span className="no-solution-text">Solution not yet available</span>
                    )}
                </div>

                {/* Report flag icon */}
                <button
                    className="report-btn"
                    onClick={() => setReportOpen(!reportOpen)}
                    title="Report an issue"
                >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
                        <line x1="4" y1="22" x2="4" y2="15" />
                    </svg>
                </button>
            </div>

            {/* Solution panel */}
            {solutionVisible && (question.solution || question.solutionImageUrl) && (
                <div className="solution-panel">
                    <div className="solution-label">Solution</div>
                    {question.solution && <MathRenderer content={question.solution} />}
                    {question.solutionImageUrl && (
                        <img src={question.solutionImageUrl} alt="Solution" className="solution-image" />
                    )}
                </div>
            )}

            {/* Report modal */}
            {reportOpen && (
                <div className="report-modal">
                    {reportSubmitted ? (
                        <div className="report-success">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2">
                                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                                <polyline points="22 4 12 14.01 9 11.01" />
                            </svg>
                            Report submitted. Thank you!
                        </div>
                    ) : (
                        <>
                            <div className="report-header">
                                <span>Report an issue</span>
                                <button onClick={() => setReportOpen(false)} className="report-close">&times;</button>
                            </div>
                            <select value={reportType} onChange={e => setReportType(e.target.value)} className="report-select">
                                <option value="incorrect">Incorrect answer/solution</option>
                                <option value="unclear">Unclear question</option>
                                <option value="formatting">Formatting issue</option>
                                <option value="other">Other</option>
                            </select>
                            <textarea
                                value={reportDesc}
                                onChange={e => setReportDesc(e.target.value)}
                                placeholder="Describe the issue (optional)..."
                                className="report-textarea"
                                rows={3}
                            />
                            <button onClick={handleReport} className="btn btn-report-submit">Submit Report</button>
                        </>
                    )}
                </div>
            )}

            {question.source && (
                <div className="question-source">Source: {question.source}</div>
            )}
        </div>
    );
}
