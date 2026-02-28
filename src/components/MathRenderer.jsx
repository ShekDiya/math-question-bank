'use client';

import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';

export default function MathRenderer({ content, className = '' }) {
    if (!content) return null;

    // Split content into text blocks and SVG blocks, render each appropriately
    const parts = splitSvg(content);

    return (
        <div className={`math-renderer ${className}`}>
            {parts.map((part, i) =>
                part.type === 'svg' ? (
                    <div key={i} dangerouslySetInnerHTML={{ __html: part.content }} />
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
