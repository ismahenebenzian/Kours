const { createQuizPrompt } = require('../prompts/quiz.prompt');

function extractHtmlSummary(rawText) {
    const titleMatch = rawText.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (titleMatch && titleMatch[1].trim()) {
        return titleMatch[1].replace(/\s+/g, ' ').trim();
    }
    return rawText.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);
}

function tryParseJsonString(candidate) {
    if (typeof candidate !== 'string') {
        return null;
    }

    const cleaned = candidate
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

    if (!cleaned) {
        return null;
    }

    return JSON.parse(cleaned);
}

function normalizeQuestionsPayload(data) {
    if (data && Array.isArray(data.questions)) {
        return data;
    }

    const candidates = [
        data,
        data?.response,
        data?.result,
        data?.output,
        data?.message?.content,
        data?.choices?.[0]?.message?.content
    ];

    for (const candidate of candidates) {
        if (candidate && Array.isArray(candidate.questions)) {
            return candidate;
        }

        if (typeof candidate === 'string') {
            const parsed = tryParseJsonString(candidate);
            if (Array.isArray(parsed)) {
                return { questions: parsed };
            }
            if (parsed && Array.isArray(parsed.questions)) {
                return parsed;
            }
        }
    }

    return data;
}

async function generateQuiz(courseText, count) {
    const rawUrl = process.env.CLOUDFLARE_WORKER_URL;
    if (!rawUrl || !rawUrl.trim()) {
        throw new Error('Variable CLOUDFLARE_WORKER_URL manquante dans .env');
    }

    const trimmedUrl = rawUrl.trim();
    const url = /^https?:\/\//i.test(trimmedUrl) ? trimmedUrl : `https://${trimmedUrl}`;
    const prompt =
        typeof createQuizPrompt === 'function'
            ? createQuizPrompt(courseText, count)
            : courseText;

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            courseText,
            prompt,
            count
        }),
        signal: AbortSignal.timeout(120000)
    });

    const rawText = await response.text();

    let parsedBody;
    try {
        parsedBody = JSON.parse(rawText);
    } catch {
        const summary = extractHtmlSummary(rawText);
        throw new Error(
            `Réponse non-JSON de Cloudflare (HTTP ${response.status}) : ${summary}`
        );
    }

    if (!response.ok) {
        throw new Error(
            parsedBody?.error ||
            parsedBody?.message ||
            `Erreur Cloudflare (HTTP ${response.status}).`
        );
    }

    let normalized;
    try {
        normalized = normalizeQuestionsPayload(parsedBody);
    } catch {
        throw new Error('Réponse invalide de Cloudflare : impossible de parser "questions".');
    }

    if (!normalized || !Array.isArray(normalized.questions)) {
        throw new Error(
            'Réponse invalide de Cloudflare : "questions" est absent ou n\'est pas un tableau.'
        );
    }

    return normalized;
}

module.exports = { generateQuiz };