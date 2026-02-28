'use client';

import { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';

export default function TopicsManager() {
    const [topics, setTopics] = useState([]);
    const [newName, setNewName] = useState('');
    const [parentId, setParentId] = useState('');
    const [error, setError] = useState('');

    useEffect(() => { fetchTopics(); }, []);

    const fetchTopics = async () => {
        const res = await fetch('/api/topics');
        const data = await res.json();
        setTopics(data.topics || []);
    };

    const handleAdd = async (e) => {
        e.preventDefault();
        if (!newName.trim()) return;
        setError('');

        const res = await fetch('/api/topics', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: newName.trim(), parentId: parentId ? parseInt(parentId) : null }),
        });

        if (res.ok) {
            setNewName('');
            setParentId('');
            fetchTopics();
        } else {
            const data = await res.json();
            setError(data.error || 'Failed to create');
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this topic?')) return;
        await fetch('/api/topics', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id }),
        });
        fetchTopics();
    };

    const parentTopics = topics.filter(t => !t.parentId);
    const allTopics = topics;

    return (
        <>
            <Navbar isAdmin />
            <div className="page-container" style={{ maxWidth: '700px' }}>
                <div className="page-header">
                    <h1 className="page-title">Manage Topics</h1>
                    <p className="page-subtitle">Organize questions by topic and subtopic</p>
                </div>

                {error && <div className="login-error" style={{ marginBottom: '1rem' }}>{error}</div>}

                <form onSubmit={handleAdd} style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
                    <input
                        value={newName}
                        onChange={e => setNewName(e.target.value)}
                        className="form-input"
                        placeholder="Topic name"
                        style={{ flex: 1, minWidth: '200px' }}
                    />
                    <select value={parentId} onChange={e => setParentId(e.target.value)} className="form-select" style={{ width: 'auto', minWidth: '160px' }}>
                        <option value="">Top-level topic</option>
                        {parentTopics.map(t => (
                            <option key={t.id} value={t.id}>↳ Subtopic of: {t.name}</option>
                        ))}
                    </select>
                    <button type="submit" className="btn btn-accent">Add Topic</button>
                </form>

                <div className="topic-list">
                    {parentTopics.map(topic => (
                        <div key={topic.id}>
                            <div className="topic-item">
                                <span className="topic-item-name">{topic.name}</span>
                                <div className="topic-item-actions">
                                    <button onClick={() => handleDelete(topic.id)} className="btn btn-sm btn-outline" style={{ color: 'var(--color-error)' }}>
                                        Delete
                                    </button>
                                </div>
                            </div>
                            {allTopics.filter(c => c.parentId === topic.id).map(child => (
                                <div key={child.id} className="topic-item topic-item-child">
                                    <span className="topic-item-name" style={{ fontSize: '0.85rem' }}>↳ {child.name}</span>
                                    <div className="topic-item-actions">
                                        <button onClick={() => handleDelete(child.id)} className="btn btn-sm btn-outline" style={{ color: 'var(--color-error)' }}>
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ))}
                    {/* Orphan topics without parents that aren't parents themselves */}
                    {allTopics.filter(t => !t.parentId && !allTopics.some(c => c.parentId === t.id)).length === 0 && parentTopics.length === 0 && (
                        <div className="empty-state">
                            <div className="empty-state-icon">π</div>
                            <p className="empty-state-text">No topics created yet</p>
                            <p className="empty-state-subtext">Add your first topic above</p>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
