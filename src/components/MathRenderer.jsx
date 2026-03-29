'use client';

import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';

export default function MathRenderer({ content, className = '', imageUrl = null }) {
    if (!content) return null;

    // Split content into text blocks and SVG blocks, render each appropriately
    const parts = splitSvg(content);

    return (
        <div className={`math-renderer ${className}`}>
            {parts.map((part, i) =>
                part.type === 'svg' ? (
                    // If an imageUrl is provided, replace SVG diagrams with the uploaded image
                    imageUrl ? (
                        <div key={i} className="math-renderer-image">
                            <img src={imageUrl} alt="Question diagram" />
                        </div>
                    ) : (
                        <div key={i} dangerouslySetInnerHTML={{ __html: part.content }} />
                    )
                ) : (
                    <ReactMarkdown
                        key={i}
                        remarkPlugins={[remarkMath, remarkGfm]}
                        rehypePlugins={[rehypeKatex]}
                    >
                        {part.content}
                    </ReactMarkdown>
                )
            )}
            {/* If imageUrl exists but content has no SVG blocks, show image after content */}
            {imageUrl && !parts.some(p => p.type === 'svg') && (
                <div className="math-renderer-image">
                    <img src={imageUrl} alt="Question diagram" />
                </div>
            )}
        </div>
    );
}

/** Split content string into alternating text and svg segments */
function splitSvg(content) {
    const parts = [];
    const regex = /<svg[\s\S]*?<\/svg>/gi;
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(content)) !== null) {
        // Text before this SVG
        if (match.index > lastIndex) {
            const text = content.slice(lastIndex, match.index).trim();
            if (text) parts.push({ type: 'text', content: text });
        }
        parts.push({ type: 'svg', content: match[0] });
        lastIndex = regex.lastIndex;
    }

    // Remaining text after last SVG
    const remaining = content.slice(lastIndex).trim();
    if (remaining) parts.push({ type: 'text', content: remaining });

    return parts.length ? parts : [{ type: 'text', content }];
}
