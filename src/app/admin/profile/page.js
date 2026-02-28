'use client';

import { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';

export default function AdminProfile() {
    const [profile, setProfile] = useState({ name: '', title: '', bio: '', email: '', imageUrl: '' });
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        fetch('/api/profile').then(r => r.json()).then(d => {
            if (d.profile) setProfile(d.profile);
        });
    }, []);

    const handleSave = async () => {
        setSaving(true);
        await fetch('/api/profile', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(profile),
        });
        setSaving(false);
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
    };

    return (
        <>
            <Navbar isAdmin />
            <div className="page-container" style={{ maxWidth: '700px' }}>
                <div className="page-header">
                    <h1 className="page-title">Instructor Profile</h1>
                    <p className="page-subtitle">This information is shown to students</p>
                </div>

                {saved && <div className="toast success">✓ Profile saved!</div>}

                <div className="profile-image-upload">
                    <div className="profile-image-preview">
                        {profile.imageUrl ? (
                            <img src={profile.imageUrl} alt="Profile" />
                        ) : (
                            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-surface-muted)', color: 'var(--color-text-muted)' }}>
                                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                    <circle cx="12" cy="7" r="4" />
                                </svg>
                            </div>
                        )}
                    </div>
                    <div>
                        <label className="form-label" style={{ marginBottom: '0.3rem' }}>Profile Image URL</label>
                        <input
                            value={profile.imageUrl || ''}
                            onChange={e => setProfile({ ...profile, imageUrl: e.target.value })}
                            className="form-input"
                            placeholder="https://... or /uploads/photo.jpg"
                            style={{ width: '350px' }}
                        />
                        <p style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
                            Paste an image URL or place image in public/uploads/ and use /uploads/filename.jpg
                        </p>
                    </div>
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label className="form-label">Name</label>
                        <input value={profile.name || ''} onChange={e => setProfile({ ...profile, name: e.target.value })} className="form-input" placeholder="Your name" />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Title</label>
                        <input value={profile.title || ''} onChange={e => setProfile({ ...profile, title: e.target.value })} className="form-input" placeholder="e.g., Mathematics Instructor" />
                    </div>
                </div>

                <div className="form-group">
                    <label className="form-label">Bio</label>
                    <textarea
                        value={profile.bio || ''}
                        onChange={e => setProfile({ ...profile, bio: e.target.value })}
                        className="form-input"
                        placeholder="A short paragraph about yourself..."
                        rows={4}
                        style={{ resize: 'vertical' }}
                    />
                </div>

                <div className="form-group">
                    <label className="form-label">Email (optional)</label>
                    <input value={profile.email || ''} onChange={e => setProfile({ ...profile, email: e.target.value })} className="form-input" placeholder="your@email.com" style={{ maxWidth: '400px' }} />
                </div>

                <div className="form-actions">
                    <button onClick={handleSave} className="btn btn-accent" disabled={saving}>
                        {saving ? 'Saving...' : 'Save Profile'}
                    </button>
                </div>
            </div>
        </>
    );
}
