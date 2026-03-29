'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import MathRenderer from '@/components/MathRenderer';
import ImageUploader from '@/components/ImageUploader';

export default function NewQuestion() {
    const router = useRouter();
    const [type, setType] = useState('mcq');
    const [content, setContent] = useState('');
    const [solution, setSolution] = useState('');
    const [difficulty, setDifficulty] = useState('');
    const [source, setSource] = useState('');
    const [imageUrl, setImageUrl] = useState('');
    const [topics, setTopics] = useState([]);
    const [selectedTopics, setSelectedTopics] = useState([]);
    const [saving, setSaving] = useState(false);
    const [savedCode, setSavedCode] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        fetch('/api/topics').then(r => r.json()).then(d => setTopics(d.topics || []));
    }, []);

    const handleSave = async () => {
        if (!content.trim()) { setError('Question content is required'); return; }
        setSaving(true);
        setError('');

        try {
            const res = await fetch('/api/questions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    type, content, solution: solution || null,
                    difficulty: difficulty || null, source: source || null,
                    imageUrl: imageUrl || null,
                    topicIds: selectedTopics,
                }),
            });

            if (!res.ok) {
                const data = await res.json();
                setError(data.error || 'Failed to save');
                setSaving(false);
                return;
            }

            const data = await res.json();
            setSavedCode(data.code);
        } catch (err) {
            setError('Connection error');
        }
        setSaving(false);
    };

    const handleSaveAndNew = async () => {
        await handleSave();
        setContent('');
        setSolution('');
        setDifficulty('');
        setSource('');
        setImageUrl('');
    };

    const toggleTopic = (id) => {
        setSelectedTopics(prev =>
            prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]
        );
    };

    return (
        <>
            <Navbar isAdmin />
            <div className="page-container">
                <div className="page-header">
                    <h1 className="page-title">Add New Question</h1>
                    <p className="page-subtitle">Create a single question with live preview</p>
                </div>

                {savedCode && (
                    <div className="toast success" onClick={() => setSavedCode('')}>
                        ✓ Saved as <strong>{savedCode}</strong>
                    </div>
                )}
                {error && <div className="login-error" style={{ marginBottom: '1rem' }}>{error}</div>}

                <div className="form-row" style={{ marginBottom: '1.25rem' }}>
                    <div className="form-group" style={{ margin: 0 }}>
                        <label className="form-label">Question Type</label>
                        <select value={type} onChange={e => setType(e.target.value)} className="form-select">
                            <option value="mcq">MCQ</option>
                            <option value="subjective">Subjective</option>
                        </select>
                    </div>
                    <div className="form-group" style={{ margin: 0 }}>
                        <label className="form-label">Difficulty</label>
                        <select value={difficulty} onChange={e => setDifficulty(e.target.value)} className="form-select">
                            <option value="">Not set</option>
                            <option value="easy">Easy</option>
                            <option value="medium">Medium</option>
                            <option value="hard">Hard</option>
                        </select>
                    </div>
                </div>

                <div className="form-group">
                    <label className="form-label">Source (optional)</label>
                    <input value={source} onChange={e => setSource(e.target.value)} className="form-input" placeholder="e.g., RD Sharma Ch.3 Pg.45" />
                </div>

                <div className="form-group">
                    <label className="form-label">Topics</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                        {topics.map(t => (
                            <button
                                key={t.id}
                                type="button"
                                className={`filter-chip ${selectedTopics.includes(t.id) ? 'active' : ''}`}
                                onClick={() => toggleTopic(t.id)}
                            >{t.name}</button>
                        ))}
                        {topics.length === 0 && <span style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>No topics. Create them in Topics page.</span>}
                    </div>
                </div>

                <hr className="math-divider" />

                <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '0.75rem' }}>Question Content</h3>
                <div className="editor-layout">
                    <div className="editor-pane">
                        <div className="editor-pane-header">LaTeX + Markdown Input</div>
                        <textarea
                            value={content}
                            onChange={e => setContent(e.target.value)}
                            className="editor-textarea"
                            placeholder={"Paste your LaTeX+Markdown question here...\n\nUse $...$ for inline math\nUse $$...$$ for display math\n\nFor MCQ, include options like:\n(a) $x^2$\n(b) $2x$"}
                        />
                    </div>
                    <div className="editor-pane">
                        <div className="editor-pane-header">Live Preview</div>
                        <div className="editor-preview">
                            {content ? <MathRenderer content={content} imageUrl={imageUrl || null} /> : <span style={{ color: 'var(--color-text-muted)' }}>Preview will appear here...</span>}
                        </div>
                    </div>
                </div>

                {/* Question diagram image upload */}
                <ImageUploader
                    label="Question Diagram / Graph (optional — replaces SVG if present)"
                    currentUrl={imageUrl || null}
                    onUpload={(url) => setImageUrl(url)}
                    onRemove={() => setImageUrl('')}
                />

                {type === 'mcq' && (
                    <div className="form-group" style={{ marginTop: '1rem' }}>
                        <label className="form-label">Correct Answer (for MCQ)</label>
                        <input
                            value={solution}
                            onChange={e => setSolution(e.target.value)}
                            className="form-input"
                            placeholder="e.g., (b) or write the full solution"
                            style={{ maxWidth: '400px' }}
                        />
                    </div>
                )}

                {type === 'subjective' && (
                    <>
                        <hr className="math-divider" />
                        <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '0.75rem' }}>Solution (optional — can add later)</h3>
                        <div className="editor-layout">
                            <div className="editor-pane">
                                <div className="editor-pane-header">Solution Input</div>
                                <textarea
                                    value={solution}
                                    onChange={e => setSolution(e.target.value)}
                                    className="editor-textarea"
                                    placeholder="Paste solution LaTeX+Markdown here... (optional)"
                                    style={{ minHeight: '200px' }}
                                />
                            </div>
                            <div className="editor-pane">
                                <div className="editor-pane-header">Solution Preview</div>
                                <div className="editor-preview" style={{ minHeight: '200px' }}>
                                    {solution ? <MathRenderer content={solution} /> : <span style={{ color: 'var(--color-text-muted)' }}>Solution preview...</span>}
                                </div>
                            </div>
                        </div>
                    </>
                )}

                <div className="form-actions">
                    <button onClick={handleSave} className="btn btn-accent" disabled={saving}>
                        {saving ? 'Saving...' : 'Save Question'}
                    </button>
                    <button onClick={handleSaveAndNew} className="btn btn-primary" disabled={saving}>
                        Save & Create Another
                    </button>
                    <button onClick={() => router.push('/admin')} className="btn btn-outline">Cancel</button>
                </div>
            </div>
        </>
    );
}
