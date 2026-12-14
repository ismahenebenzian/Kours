const { generateQuiz } = require('../services/ollama.service');

function isValidQuestion(question) {
    if (
        !question ||
        typeof question.text !== 'string' ||
        !question.text.trim() ||
        !Array.isArray(question.options) ||
        question.options.length !== 4
    ) {
        return false;
    }

    const validOptions = question.options.every(
        (option) =>
            option &&
            typeof option.text === 'string' &&
            option.text.trim().length > 0 &&
            typeof option.isCorrect === 'boolean'
    );

    if (!validOptions) {
        return false;
    }

    const correctCount = question.options.filter((option) => option.isCorrect).length;
    return correctCount === 1;
}

async function createQuiz(req, res) {
    try {
        const { courseText, count } = req.body || {};

        if (
            typeof courseText !== 'string' ||
            !courseText.trim() ||
            !Number.isInteger(count) ||
            count < 1 ||
            count > 50
        ) {
            return res.status(400).json({
                success: false,
                error: 'Données invalides (courseText requis et count entre 1 et 50).'
            });
        }

        const quiz = await generateQuiz(courseText, count);

        if (!quiz || !Array.isArray(quiz.questions)) {
            throw new Error('Format de quiz invalide.');
        }

        const validQuestions = quiz.questions.filter(isValidQuestion);

        if (validQuestions.length === 0) {
            throw new Error('Aucune question valide générée.');
        }

        const selectedQuestions = validQuestions.slice(0, count);

        return res.json({
            success: true,
            questions: selectedQuestions,
            count: selectedQuestions.length
        });
    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            error: error.message || 'Erreur interne lors de la génération du quiz.'
        });
    }
}

module.exports = { createQuiz };