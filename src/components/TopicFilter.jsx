'use client';

import { useRouter, useSearchParams } from 'next/navigation';

export default function TopicFilter({ topics = [], basePath = '/practice' }) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const selectedTopic = searchParams.get('topic') || '';
    const selectedType = searchParams.get('type') || '';
    const selectedDifficulty = searchParams.get('difficulty') || '';

    const handleFilter = (key, value) => {
        const params = new URLSearchParams(searchParams.toString());
        if (value) {
            params.set(key, value);
        } else {
            params.delete(key);
        }
        params.delete('page');
        router.push(`${basePath}?${params.toString()}`);
    };

    // Group topics: parents and their children
    const parentTopics = topics.filter(t => !t.parentId);
    const childTopics = topics.filter(t => t.parentId);

    return (
        <aside className="topic-filter">
            <h3 className="filter-title">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                </svg>
                Filters
            </h3>

            {/* Question Type */}
            <div className="filter-section">
                <label className="filter-label">Question Type</label>
                <div className="filter-options">
                    <button
                        className={`filter-chip ${selectedType === '' ? 'active' : ''}`}
                        onClick={() => handleFilter('type', '')}
                    >All</button>
                    <button
                        className={`filter-chip ${selectedType === 'mcq' ? 'active' : ''}`}
                        onClick={() => handleFilter('type', 'mcq')}
                    >MCQ</button>
                    <button
                        className={`filter-chip ${selectedType === 'subjective' ? 'active' : ''}`}
                        onClick={() => handleFilter('type', 'subjective')}
                    >Subjective</button>
                </div>
            </div>

            {/* Difficulty */}
            <div className="filter-section">
                <label className="filter-label">Difficulty</label>
                <div className="filter-options">
                    <button
                        className={`filter-chip ${selectedDifficulty === '' ? 'active' : ''}`}
                        onClick={() => handleFilter('difficulty', '')}
                    >All</button>
                    {['easy', 'medium', 'hard'].map(d => (
                        <button
                            key={d}
                            className={`filter-chip ${selectedDifficulty === d ? 'active' : ''}`}
                            onClick={() => handleFilter('difficulty', d)}
                        >{d.charAt(0).toUpperCase() + d.slice(1)}</button>
                    ))}
                </div>
            </div>

            {/* Topics */}
            <div className="filter-section">
                <label className="filter-label">Topics</label>
                <div className="filter-topic-list">
                    <button
                        className={`filter-topic-item ${selectedTopic === '' ? 'active' : ''}`}
                        onClick={() => handleFilter('topic', '')}
                    >
                        All Topics
                    </button>
                    {parentTopics.map(topic => (
                        <div key={topic.id} className="filter-topic-group">
                            <button
                                className={`filter-topic-item ${selectedTopic === String(topic.id) ? 'active' : ''}`}
                                onClick={() => handleFilter('topic', String(topic.id))}
                            >
                                {topic.name}
                            </button>
                            {childTopics
                                .filter(c => c.parentId === topic.id)
                                .map(child => (
                                    <button
                                        key={child.id}
                                        className={`filter-topic-item filter-topic-child ${selectedTopic === String(child.id) ? 'active' : ''}`}
                                        onClick={() => handleFilter('topic', String(child.id))}
                                    >
                                        {child.name}
                                    </button>
                                ))}
                        </div>
                    ))}
                    {/* Orphan topics (no parent, not a parent themselves) */}
                    {topics
                        .filter(t => !t.parentId && !childTopics.some(c => c.parentId === t.id))
                        .length === 0 && parentTopics.length === 0 && (
                            <span className="filter-empty">No topics yet</span>
                        )}
                </div>
            </div>
        </aside>
    );
}
