'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import MathRenderer from '@/components/MathRenderer';
import ImageUploader from '@/components/ImageUploader';

export default function EditQuestion() {
    const router = useRouter();
    const params = useParams();
    const id = params.id;

    const [loading, setLoading] = useState(true);
    const [type, setType] = useState('mcq');
    const [code, setCode] = useState('');
    const [content, setContent] = useState('');
    const [solution, setSolution] = useState('');
    const [difficulty, setDifficulty] = useState('');
    const [source, setSource] = useState('');
    const [imageUrl, setImageUrl] = useState('');
    const [solutionImageUrl, setSolutionImageUrl] = useState('');
    const [topics, setTopics] = useState([]);
    const [allTopics, setAllTopics] = useState([]);
    const [selectedTopics, setSelectedTopics] = useState([]);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        Promise.all([
            fetch(`/api/questions/${id}`).then(r => r.json()),
            fetch('/api/topics').then(r => r.json()),
        ]).then(([qData, tData]) => {
            const q = qData.question;
            if (q) {
                setType(q.type);
                setCode(q.code);
                setContent(q.content || '');
                setSolution(q.solution || '');
                setDifficulty(q.difficulty || '');
                setSource(q.source || '');
                setImageUrl(q.imageUrl || '');
                setSolutionImageUrl(q.solutionImageUrl || '');
            }
            setAllTopics(tData.topics || []);
            setLoading(false);
        }).catch(() => {
            setError('Failed to load question');
            setLoading(false);
        });
    }, [id]);

    const toggleTopic = (tid) => {
        setSelectedTopics(prev =>
            prev.includes(tid) ? prev.filter(t => t !== tid) : [...prev, tid]
        );
    };

    const handleSave = async () => {
        if (!content.trim()) { setError('Question content is required'); return; }
        setSaving(true);
        setError('');
        setSaved(false);

        try {
            const res = await fetch(`/api/questions/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    type, content, solution: solution || null,
                    difficulty: difficulty || null, source: source || null,
                    imageUrl: imageUrl || null,
                    solutionImageUrl: solutionImageUrl || null,
                    topicIds: selectedTopics.length > 0 ? selectedTopics : undefined,
                }),
            });

            if (!res.ok) {
                const data = await res.json();
                setError(data.error || 'Failed to save');
            } else {
                setSaved(true);
                setTimeout(() => setSaved(false), 3000);
            }
        } catch {
            setError('Connection error');
        }
        setSaving(false);
    };

    if (loading) {
        return (
            <>
                <Navbar isAdmin />
                <div className="page-container">
                    <div className="loading"><span className="loading-spinner">∞</span></div>
                </div>
            </>
        );
    }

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
                    <span className="breadcrumb-current">Edit {code}</span>
                </div>

                <div className="page-header">
                    <h1 className="page-title">Edit Question</h1>
                    <p className="page-subtitle">
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>{code}</span>
                        {' · '}
                        <span className={`badge badge-type badge-${type}`}>{type === 'mcq' ? 'MCQ' : 'Subjective'}</span>
                    </p>
                </div>

                {saved && <div className="toast success">✓ Changes saved</div>}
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
                        {allTopics.map(t => (
                            <button
                                key={t.id}
                                type="button"
                                className={`filter-chip ${selectedTopics.includes(t.id) ? 'active' : ''}`}
                                onClick={() => toggleTopic(t.id)}
                            >{t.name}</button>
                        ))}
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
                            placeholder="Question LaTeX+Markdown here..."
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
                    label="Question Diagram / Graph (replaces SVG if present)"
                    currentUrl={imageUrl || null}
                    onUpload={(url) => setImageUrl(url)}
                    onRemove={() => setImageUrl('')}
                />

                <hr className="math-divider" />

                <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '0.75rem' }}>Solution</h3>
                <div className="editor-layout">
                    <div className="editor-pane">
                        <div className="editor-pane-header">Solution Input</div>
                        <textarea
                            value={solution}
                            onChange={e => setSolution(e.target.value)}
                            className="editor-textarea"
                            placeholder="Solution LaTeX+Markdown here..."
                            style={{ minHeight: '200px' }}
                        />
                    </div>
                    <div className="editor-pane">
                        <div className="editor-pane-header">Solution Preview</div>
                        <div className="editor-preview" style={{ minHeight: '200px' }}>
                            {solution ? <MathRenderer content={solution} imageUrl={solutionImageUrl || null} /> : <span style={{ color: 'var(--color-text-muted)' }}>Solution preview...</span>}
                        </div>
                    </div>
                </div>

                {/* Solution diagram image upload */}
                <ImageUploader
                    label="Solution Diagram / Graph (optional)"
                    currentUrl={solutionImageUrl || null}
                    onUpload={(url) => setSolutionImageUrl(url)}
                    onRemove={() => setSolutionImageUrl('')}
                />

                <div className="form-actions">
                    <button onClick={handleSave} className="btn btn-accent" disabled={saving}>
                        {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button onClick={() => router.push('/admin/questions')} className="btn btn-outline">Back to Questions</button>
                </div>
            </div>
        </>
    );
}
