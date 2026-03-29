'use client';

import { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import MathRenderer from '@/components/MathRenderer';
import { parseQuestionsBatch } from '@/lib/parser';

export default function BatchImport() {
    const [rawInput, setRawInput] = useState('');
    const [parsed, setParsed] = useState([]);
    const [selected, setSelected] = useState(new Set());
    const [topics, setTopics] = useState([]);
    const [selectedTopics, setSelectedTopics] = useState([]);
    const [saving, setSaving] = useState(false);
    const [importState, setImportState] = useState(null); // null | { imported, codes, duplicates }
    const [formatWarning, setFormatWarning] = useState('');

    useEffect(() => {
        fetch('/api/topics').then(r => r.json()).then(d => setTopics(d.topics || []));
    }, []);

    // Format detection — warn if user pastes solution content here
    useEffect(() => {
        if (rawInput.includes('===SOLUTION_SEPARATOR===') || rawInput.match(/\[CODE:\s*[\w-]+\s*\]/i)) {
            setFormatWarning('solution');
        } else {
            setFormatWarning('');
        }
    }, [rawInput]);

    const handleParse = () => {
        const items = parseQuestionsBatch(rawInput);
        setParsed(items);
        setSelected(new Set(items.filter(i => !i.error).map((_, idx) => idx)));
        setImportState(null);
    };

    const toggleSelect = (idx) => {
        setSelected(prev => {
            const next = new Set(prev);
            next.has(idx) ? next.delete(idx) : next.add(idx);
            return next;
        });
    };

    const selectAll = () => setSelected(new Set(parsed.filter(i => !i.error).map((_, idx) => idx)));
    const deselectAll = () => setSelected(new Set());

    const toggleTopic = (id) => {
        setSelectedTopics(prev =>
            prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]
        );
    };

    const handleImport = async () => {
        setSaving(true);
        const items = parsed
            .filter((_, idx) => selected.has(idx))
            .map(p => ({
                type: p.type,
                content: p.content,
                solution: p.solution || null,
                source: p.source || null,
            }));

        try {
            const res = await fetch('/api/questions/batch', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ items, topicIds: selectedTopics }),
            });
            const data = await res.json();

            if (data.error) {
                setImportState({ error: data.error });
            } else {
                const codes = data.questions?.map(q => q.code) || [];
                setImportState({
                    imported: data.imported,
                    duplicates: data.duplicates || 0,
                    codes,
                    duplicateItems: data.duplicateItems || [],
                });
                // Mark items as imported
                setParsed([]);
                setSelected(new Set());
                setRawInput('');
            }
        } catch (err) {
            setImportState({ error: 'Connection error' });
        }
        setSaving(false);
    };

    const handleImportMore = () => {
        setImportState(null);
        setParsed([]);
        setSelected(new Set());
        setRawInput('');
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
                    <span className="breadcrumb-current">Import</span>
                </div>

                <div className="page-header">
                    <h1 className="page-title">📥 Import Questions</h1>
                    <p className="page-subtitle">Paste the AI-generated output with ===QUESTION_SEPARATOR=== markers</p>
                </div>

                {/* Import success state — replaces the form */}
                {importState && !importState.error && (
                    <div className="import-success-panel">
                        <div className="import-success-icon">✓</div>
                        <div className="import-success-title">
                            Imported {importState.imported} question{importState.imported !== 1 ? 's' : ''}
                            {importState.duplicates > 0 && (
                                <span className="import-dup-note"> · {importState.duplicates} duplicate{importState.duplicates !== 1 ? 's' : ''} skipped</span>
                            )}
                        </div>
                        {importState.codes.length > 0 && (
                            <div className="import-success-codes">
                                Codes: {importState.codes.join(', ')}
                            </div>
                        )}
                        {importState.duplicateItems?.length > 0 && (
                            <div className="import-dup-list">
                                {importState.duplicateItems.map((d, i) => (
                                    <div key={i} className="import-dup-item">
                                        ⚠ Already exists as <strong>{d.existingCode}</strong>
                                    </div>
                                ))}
                            </div>
                        )}
                        <button onClick={handleImportMore} className="btn btn-primary" style={{ marginTop: '1rem' }}>
                            Import More Questions
                        </button>
                    </div>
                )}

                {importState?.error && (
                    <div style={{ padding: '1rem', background: 'var(--color-error-soft)', border: '1px solid var(--color-error)', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', color: 'var(--color-error)' }}>
                        <strong>Error:</strong> {importState.error}
                    </div>
                )}

                {/* Only show the input form if not in success state */}
                {(!importState || importState.error) && (
                    <>
                        {/* Format detection warning */}
                        {formatWarning === 'solution' && (
                            <div className="format-warning">
                                ⚠ This looks like <strong>solution content</strong>. Did you mean{' '}
                                <a href="/admin/questions/solutions">Add Solutions</a>?
                            </div>
                        )}

                        <div style={{ marginBottom: '1rem' }}>
                            <label className="form-label">Assign Topics to All Questions</label>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                                {topics.map(t => (
                                    <button
                                        key={t.id}
                                        type="button"
                                        className={`filter-chip ${selectedTopics.includes(t.id) ? 'active' : ''}`}
                                        onClick={() => toggleTopic(t.id)}
                                    >{t.name}</button>
                                ))}
                                {topics.length === 0 && <span style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>No topics yet</span>}
                            </div>
                        </div>

                        <textarea
                            value={rawInput}
                            onChange={e => setRawInput(e.target.value)}
                            className="batch-textarea"
                            placeholder={"Paste your AI-generated output here...\n\nEach question should be separated by:\n===QUESTION_SEPARATOR===\n\nFormat:\n[TYPE: mcq]\n[SOURCE: Book, Page]\n\n[QUESTION]\nYour question with $LaTeX$ here...\n\n[SOLUTION]\nSolution text\n\n===QUESTION_SEPARATOR==="}
                            rows={12}
                        />

                        <div className="form-actions">
                            <button onClick={handleParse} className="btn btn-primary" disabled={!rawInput.trim()}>
                                Parse Questions
                            </button>
                        </div>

                        {parsed.length > 0 && (
                            <div className="batch-preview">
                                <div className="batch-preview-header">
                                    <span className="batch-count">{parsed.length} question{parsed.length !== 1 ? 's' : ''} found — {selected.size} selected</span>
                                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                                        <button onClick={selectAll} className="btn btn-sm btn-outline">Select All</button>
                                        <button onClick={deselectAll} className="btn btn-sm btn-outline">Deselect All</button>
                                    </div>
                                </div>

                                {parsed.map((item, idx) => (
                                    <div key={idx} className={`batch-item ${item.error ? 'error' : ''}`} style={{ animationDelay: `${idx * 60}ms` }}>
                                        <div className="batch-item-header">
                                            <div className="batch-item-check">
                                                <input
                                                    type="checkbox"
                                                    checked={selected.has(idx)}
                                                    onChange={() => toggleSelect(idx)}
                                                    disabled={!!item.error}
                                                />
                                                <span className={`badge badge-type badge-${item.type}`}>
                                                    {item.type === 'mcq' ? 'MCQ' : 'Subjective'}
                                                </span>
                                                {item.source && <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>{item.source}</span>}
                                            </div>
                                            {item.error && <span style={{ fontSize: '0.8rem', color: 'var(--color-error)' }}>⚠ {item.error}</span>}
                                        </div>
                                        <div style={{ borderTop: '1px solid var(--color-border-light)', paddingTop: '0.75rem', marginTop: '0.5rem' }}>
                                            <MathRenderer content={item.content} />
                                            {item.solution && (
                                                <div style={{ marginTop: '0.5rem', padding: '0.5rem', background: '#f0fdf4', borderRadius: 'var(--radius-sm)', fontSize: '0.88rem' }}>
                                                    <strong style={{ fontSize: '0.75rem', color: '#166534' }}>SOLUTION:</strong>
                                                    <MathRenderer content={item.solution} />
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}

                                <div className="form-actions">
                                    <button onClick={handleImport} className="btn btn-accent" disabled={saving || selected.size === 0}>
                                        {saving ? 'Importing...' : `Import ${selected.size} Question${selected.size !== 1 ? 's' : ''}`}
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </>
    );
}
