'use client';

import { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import MathRenderer from '@/components/MathRenderer';
import { parseSolutionsBatch } from '@/lib/parser';

export default function SolutionsUpload() {
    const [mode, setMode] = useState('single');

    // Single mode
    const [code, setCode] = useState('');
    const [solution, setSolution] = useState('');
    const [singleResult, setSingleResult] = useState(null);
    const [singleSaving, setSingleSaving] = useState(false);

    // Batch mode
    const [rawInput, setRawInput] = useState('');
    const [parsed, setParsed] = useState([]);
    const [batchResult, setBatchResult] = useState(null);
    const [batchSaving, setBatchSaving] = useState(false);
    const [formatWarning, setFormatWarning] = useState('');

    // Format detection
    useEffect(() => {
        if (rawInput.includes('===QUESTION_SEPARATOR===')) {
            setFormatWarning('question');
        } else {
            setFormatWarning('');
        }
    }, [rawInput]);

    const handleSingleSave = async () => {
        if (!code || !solution) return;
        setSingleSaving(true);
        try {
            const res = await fetch('/api/questions/solutions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ items: [{ code: code.trim(), solution }] }),
            });
            const data = await res.json();
            setSingleResult(data.results?.[0] || { error: 'Unknown error' });
        } catch {
            setSingleResult({ status: 'error', error: 'Connection error' });
        }
        setSingleSaving(false);
    };

    const handleBatchParse = () => {
        const items = parseSolutionsBatch(rawInput);
        setParsed(items);
        setBatchResult(null);
    };

    const handleBatchSave = async () => {
        setBatchSaving(true);
        const items = parsed
            .filter(p => !p.error)
            .map(p => ({ code: p.code, solution: p.solution }));

        try {
            const res = await fetch('/api/questions/solutions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ items }),
            });
            const data = await res.json();
            setBatchResult(data);
        } catch {
            setBatchResult({ error: 'Connection error' });
        }
        setBatchSaving(false);
    };

    return (
        <>
            <Navbar isAdmin />
            <div className="page-container">
                {/* Breadcrumbs */}
                <div className="breadcrumbs">
                    <a href="/admin">Admin</a>
                    <span className="breadcrumb-sep">›</span>
                    <a href="/admin/questions">Questions</a>
                    <span className="breadcrumb-sep">›</span>
                    <span className="breadcrumb-current">Add Solutions</span>
                </div>

                <div className="page-header">
                    <h1 className="page-title">📝 Add Solutions</h1>
                    <p className="page-subtitle">Add solutions to existing questions using question codes</p>
                </div>

                <div className="tab-group">
                    <button className={`tab-btn ${mode === 'single' ? 'active' : ''}`} onClick={() => setMode('single')}>
                        Single Solution
                    </button>
                    <button className={`tab-btn ${mode === 'batch' ? 'active' : ''}`} onClick={() => setMode('batch')}>
                        Batch Upload
                    </button>
                </div>

                {mode === 'single' && (
                    <div>
                        <div className="form-group">
                            <label className="form-label">Question Code</label>
                            <input
                                value={code}
                                onChange={e => setCode(e.target.value)}
                                className="form-input"
                                placeholder="e.g., MCQ-0042"
                                style={{ maxWidth: '300px', fontFamily: 'var(--font-mono)' }}
                            />
                        </div>

                        <div className="editor-layout">
                            <div className="editor-pane">
                                <div className="editor-pane-header">Solution (LaTeX + Markdown)</div>
                                <textarea
                                    value={solution}
                                    onChange={e => setSolution(e.target.value)}
                                    className="editor-textarea"
                                    placeholder="Paste solution LaTeX here..."
                                />
                            </div>
                            <div className="editor-pane">
                                <div className="editor-pane-header">Preview</div>
                                <div className="editor-preview">
                                    {solution ? <MathRenderer content={solution} /> : <span style={{ color: 'var(--color-text-muted)' }}>Preview...</span>}
                                </div>
                            </div>
                        </div>

                        {singleResult && (
                            <div style={{
                                padding: '0.75rem 1rem', marginTop: '1rem', borderRadius: 'var(--radius-sm)',
                                background: singleResult.status === 'updated' ? '#f0fdf4' : 'var(--color-error-soft)',
                                color: singleResult.status === 'updated' ? '#166534' : 'var(--color-error)',
                                fontWeight: 500, fontSize: '0.9rem'
                            }}>
                                {singleResult.status === 'updated' ? `✓ Solution saved for ${singleResult.code}` :
                                    singleResult.status === 'not_found' ? `✗ Question code "${singleResult.code}" not found` :
                                        `✗ ${singleResult.error}`}
                            </div>
                        )}

                        <div className="form-actions">
                            <button onClick={handleSingleSave} className="btn btn-accent" disabled={singleSaving || !code || !solution}>
                                {singleSaving ? 'Saving...' : 'Save Solution'}
                            </button>
                        </div>
                    </div>
                )}

                {mode === 'batch' && (
                    <div>
                        {/* Format detection warning */}
                        {formatWarning === 'question' && (
                            <div className="format-warning">
                                ⚠ This looks like <strong>question content</strong>. Did you mean{' '}
                                <a href="/admin/questions/batch">Import Questions</a>?
                            </div>
                        )}

                        <textarea
                            value={rawInput}
                            onChange={e => setRawInput(e.target.value)}
                            className="batch-textarea"
                            placeholder={"Paste AI-generated solutions here...\n\nFormat:\n[CODE: MCQ-0042]\n[SOLUTION]\nSolution content with $LaTeX$...\n\n===SOLUTION_SEPARATOR===\n\n[CODE: SUB-0018]\n[SOLUTION]\nAnother solution...\n\n===SOLUTION_SEPARATOR==="}
                            rows={10}
                        />

                        <div className="form-actions" style={{ marginBottom: '1rem' }}>
                            <button onClick={handleBatchParse} className="btn btn-primary" disabled={!rawInput.trim()}>
                                Parse Solutions
                            </button>
                        </div>

                        {batchResult && (
                            <div style={{ padding: '1rem', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 'var(--radius-md)', marginBottom: '1rem' }}>
                                <strong style={{ color: '#166534' }}>✓ {batchResult.updated} of {batchResult.total} solutions updated</strong>
                                {batchResult.notFound > 0 && (
                                    <div style={{ color: 'var(--color-error)', fontSize: '0.85rem', marginTop: '0.3rem' }}>
                                        {batchResult.notFound} code(s) not found
                                    </div>
                                )}
                            </div>
                        )}

                        {parsed.length > 0 && (
                            <div className="batch-preview">
                                <span className="batch-count">{parsed.length} solution{parsed.length !== 1 ? 's' : ''} parsed</span>

                                {parsed.map((item, idx) => (
                                    <div key={idx} className={`batch-item ${item.error ? 'error' : ''}`}>
                                        <div className="batch-item-header">
                                            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: '0.88rem' }}>
                                                {item.code || 'UNKNOWN'}
                                            </span>
                                            {item.error && <span style={{ fontSize: '0.8rem', color: 'var(--color-error)' }}>⚠ {item.error}</span>}
                                        </div>
                                        {item.solution && (
                                            <div style={{ borderTop: '1px solid var(--color-border-light)', paddingTop: '0.5rem', marginTop: '0.5rem' }}>
                                                <MathRenderer content={item.solution} />
                                            </div>
                                        )}
                                    </div>
                                ))}

                                <div className="form-actions">
                                    <button onClick={handleBatchSave} className="btn btn-accent" disabled={batchSaving || parsed.filter(p => !p.error).length === 0}>
                                        {batchSaving ? 'Saving...' : `Save ${parsed.filter(p => !p.error).length} Solutions`}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </>
    );
}
