const QUESTION_SEPARATOR = '===QUESTION_SEPARATOR===';
const SOLUTION_SEPARATOR = '===SOLUTION_SEPARATOR===';

/**
 * Parse batch question input from AI-generated output.
 * Splits by QUESTION_SEPARATOR and extracts type, source, content, solution.
 */
export function parseQuestionsBatch(rawInput) {
    const blocks = rawInput
        .split(QUESTION_SEPARATOR)
        .map(b => b.trim())
        .filter(b => b.length > 0);

    return blocks.map((block, index) => {
        const parsed = {
            index,
            type: 'subjective',
            source: '',
            content: '',
            solution: '',
            error: null,
        };

        try {
            // Extract type
            const typeMatch = block.match(/\[TYPE:\s*(mcq|subjective)\s*\]/i);
            if (typeMatch) {
                parsed.type = typeMatch[1].toLowerCase();
            }

            // Extract source
            const sourceMatch = block.match(/\[SOURCE:\s*(.*?)\s*\]/i);
            if (sourceMatch) {
                parsed.source = sourceMatch[1].trim();
            }

            // Extract question content
            const questionMatch = block.match(/\[QUESTION\]\s*([\s\S]*?)(?=\[SOLUTION\]|$)/i);
            if (questionMatch) {
                parsed.content = questionMatch[1].trim();
            } else {
                // If no [QUESTION] tag, treat entire block (minus type/source) as content
                let content = block;
                content = content.replace(/\[TYPE:\s*(?:mcq|subjective)\s*\]/gi, '');
                content = content.replace(/\[SOURCE:\s*.*?\]/gi, '');
                parsed.content = content.trim();
            }

            // Extract solution
            const solutionMatch = block.match(/\[SOLUTION\]\s*([\s\S]*?)$/i);
            if (solutionMatch) {
                const sol = solutionMatch[1].trim();
                parsed.solution = sol === 'NONE' ? '' : sol;
            }

            if (!parsed.content) {
                parsed.error = 'No question content found';
            }
        } catch (e) {
            parsed.error = `Parse error: ${e.message}`;
        }

        return parsed;
    });
}

/**
 * Parse batch solution input.
 * Format: [CODE: MCQ-0042] [SOLUTION] ... ===SOLUTION_SEPARATOR===
 */
export function parseSolutionsBatch(rawInput) {
    const blocks = rawInput
        .split(SOLUTION_SEPARATOR)
        .map(b => b.trim())
        .filter(b => b.length > 0);

    return blocks.map((block, index) => {
        const parsed = {
            index,
            code: '',
            solution: '',
            error: null,
        };

        try {
            const codeMatch = block.match(/\[CODE:\s*([\w-]+)\s*\]/i);
            if (codeMatch) {
                parsed.code = codeMatch[1].trim().toUpperCase();
            } else {
                parsed.error = 'No question code [CODE: ...] found';
            }

            const solutionMatch = block.match(/\[SOLUTION\]\s*([\s\S]*?)$/i);
            if (solutionMatch) {
                parsed.solution = solutionMatch[1].trim();
            } else {
                // Treat everything after [CODE] as solution
                let sol = block;
                sol = sol.replace(/\[CODE:\s*[\w-]+\s*\]/gi, '');
                parsed.solution = sol.trim();
            }

            if (!parsed.solution) {
                parsed.error = 'No solution content found';
            }
        } catch (e) {
            parsed.error = `Parse error: ${e.message}`;
        }

        return parsed;
    });
}
