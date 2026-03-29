'use client';

import { useState, useRef } from 'react';

export default function ImageUploader({ label = 'Diagram Image', currentUrl, onUpload, onRemove }) {
    const [uploading, setUploading] = useState(false);
    const [dragOver, setDragOver] = useState(false);
    const [error, setError] = useState('');
    const inputRef = useRef(null);

    const handleFile = async (file) => {
        if (!file) return;
        setError('');
        setUploading(true);

        try {
            const formData = new FormData();
            formData.append('file', file);

            const res = await fetch('/api/upload', { method: 'POST', body: formData });
            const data = await res.json();

            if (!res.ok) {
                setError(data.error || 'Upload failed');
            } else {
                onUpload?.(data.url);
            }
        } catch {
            setError('Upload failed — connection error');
        }
        setUploading(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) handleFile(file);
    };

    const handleChange = (e) => {
        const file = e.target.files?.[0];
        if (file) handleFile(file);
        // Reset so re-selecting the same file triggers onChange
        e.target.value = '';
    };

    return (
        <div className="image-uploader-section">
            <label className="form-label">{label}</label>

            {currentUrl ? (
                <div className="image-uploader-preview">
                    <img src={currentUrl} alt="Uploaded diagram" />
                    <div className="image-uploader-preview-actions">
                        <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => inputRef.current?.click()}
                        >
                            Replace
                        </button>
                        <button
                            type="button"
                            className="btn btn-outline btn-sm btn-danger"
                            onClick={() => onRemove?.()}
                        >
                            Remove
                        </button>
                    </div>
                </div>
            ) : (
                <div
                    className={`image-uploader-dropzone ${dragOver ? 'drag-over' : ''} ${uploading ? 'uploading' : ''}`}
                    onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleDrop}
                    onClick={() => !uploading && inputRef.current?.click()}
                >
                    {uploading ? (
                        <div className="image-uploader-uploading">
                            <span className="loading-spinner">∞</span>
                            <span>Uploading...</span>
                        </div>
                    ) : (
                        <>
                            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                <polyline points="17 8 12 3 7 8" />
                                <line x1="12" y1="3" x2="12" y2="15" />
                            </svg>
                            <span>Drop an image here or click to browse</span>
                            <span className="image-uploader-hint">JPEG, PNG, WebP, GIF · Max 5MB</span>
                        </>
                    )}
                </div>
            )}

            <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleChange}
                style={{ display: 'none' }}
            />

            {error && <div className="image-uploader-error">{error}</div>}
        </div>
    );
}
