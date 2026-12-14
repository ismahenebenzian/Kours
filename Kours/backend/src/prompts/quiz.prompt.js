function createQuizPrompt(courseText, count) {
    const cleanCourse = String(courseText || '').trim();
    const safeCount = Number.isInteger(count) ? count : 5;

    return `
Tu es un professeur spécialisé dans la création de QCM pédagogiques.

MISSION :
Créer ${safeCount} questions à partir du cours fourni.

RÈGLES :
- Chaque question doit être basée uniquement sur le cours.
- Chaque question possède exactement 4 propositions.
- Une seule proposition est correcte ("isCorrect": true) et les 3 autres sont fausses ("isCorrect": false).
- Les questions doivent être claires, précises et différentes.
- N'invente aucune information absente du cours.
- Génère jusqu'à ${safeCount} questions.

COURS :
${cleanCourse}

FORMAT JSON ATTENDU :
{
    "questions": [
        {
            "text": "Quelle commande affiche le répertoire courant ?",
            "options": [
                { "text": "pwd", "isCorrect": true },
                { "text": "ls", "isCorrect": false },
                { "text": "cd", "isCorrect": false },
                { "text": "mkdir", "isCorrect": false }
            ]
        }
    ]
}

Retourne uniquement un JSON valide, sans texte avant ou après et sans balises markdown.
`.trim();
}

module.exports = { createQuizPrompt };