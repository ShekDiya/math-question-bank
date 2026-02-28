'use client';

import { useState } from 'react';
import MathRenderer from './MathRenderer';

export default function QuestionCard({ question, showSolution = false, isAdmin = false }) {
    const [solutionVisible, setSolutionVisible] = useState(showSolution);
    const [reportOpen, setReportOpen] = useState(false);
    const [reportType, setReportType] = useState('incorrect');
    const [reportDesc, setReportDesc] = useState('');
    const [reportSubmitted, setReportSubmitted] = useState(false);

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

    return (
        <div className="question-card">
            <div className="question-card-header">
                <div className="question-card-badges">
                    <span className={`badge badge-type badge-${question.type}`}>
                        {question.type === 'mcq' ? 'MCQ' : 'Subjective'}
                    </span>
                    {question.topics?.map(t => (
                        <span key={t.id} className="badge badge-topic">{t.name}</span>
                    ))}
                    {question.difficulty && (
                        <span className={`badge badge-difficulty badge-${question.difficulty}`}>
                            {question.difficulty}
                        </span>
                    )}
                </div>
                <span className="question-code">{question.code}</span>
            </div>

            <div className="question-card-content">
                <MathRenderer content={question.content} />
                {question.imageUrl && (
                    <img src={question.imageUrl} alt="Question diagram" className="question-image" />
                )}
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

                    {isAdmin && (
                        <a href={`/admin/questions/${question.id}/edit`} className="btn btn-edit">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                            </svg>
                            Edit
                        </a>
                    )}
                </div>

                {/* Report icon */}
                <button
                    className="report-btn"
                    onClick={() => setReportOpen(!reportOpen)}
                    title="Report an issue"
                >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8z" />
                        <circle cx="10" cy="9.5" r="1" fill="currentColor" />
                        <circle cx="14" cy="9.5" r="1" fill="currentColor" />
                        <path d="M12 17.5c-2.33 0-4.32-1.45-5.12-3.5h1.67c.69 1.19 1.97 2 3.45 2s2.75-.81 3.45-2h1.67c-.8 2.05-2.79 3.5-5.12 3.5z" fill="currentColor" transform="rotate(180, 12, 15.5)" />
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
