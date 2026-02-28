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
    const [result, setResult] = useState(null);

    useEffect(() => {
        fetch('/api/topics').then(r => r.json()).then(d => setTopics(d.topics || []));
    }, []);

    const handleParse = () => {
        const items = parseQuestionsBatch(rawInput);
        setParsed(items);
        setSelected(new Set(items.filter(i => !i.error).map((_, idx) => idx)));
        setResult(null);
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
            setResult(data);
        } catch (err) {
            setResult({ error: 'Connection error' });
        }
        setSaving(false);
    };

    return (
        <>
            <Navbar isAdmin />
            <div className="page-container">
                <div className="page-header">
                    <h1 className="page-title">Batch Import Questions</h1>
                    <p className="page-subtitle">Paste the AI-generated output with ===QUESTION_SEPARATOR=== markers</p>
                </div>

                {result && !result.error && (
                    <div style={{ padding: '1rem', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem' }}>
                        <strong style={{ color: '#166534' }}>✓ Imported {result.imported} questions!</strong>
                        <div style={{ marginTop: '0.5rem', fontSize: '0.85rem', fontFamily: 'var(--font-mono)' }}>
                            Codes: {result.questions?.map(q => q.code).join(', ')}
                        </div>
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
                    placeholder="Paste your AI-generated output here...&#10;&#10;Each question should be separated by:&#10;===QUESTION_SEPARATOR===&#10;&#10;Format:&#10;[TYPE: mcq]&#10;[SOURCE: Book, Page]&#10;&#10;[QUESTION]&#10;Your question with $LaTeX$ here...&#10;&#10;[SOLUTION]&#10;Solution text&#10;&#10;===QUESTION_SEPARATOR==="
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
            </div>
        </>
    );
}
