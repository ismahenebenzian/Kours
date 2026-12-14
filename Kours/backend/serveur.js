const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3000;

const quizRoutes = require('./src/routes/quiz.routes');
const courseRoutes = require('./src/routes/course.routes');
const userRoutes = require('./src/routes/user.routes');
const spaceRoutes = require('./src/routes/space.routes');

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'Serveur Kours opérationnel !'
    });
});

app.post('/data', (req, res) => {
    res.json({ recu: req.body });
});

app.use('/api', userRoutes);
app.use('/api', quizRoutes);
app.use('/api', courseRoutes);
app.use('/api', spaceRoutes);

app.listen(PORT, () => {
    console.log(`Serveur Kours : http://localhost:${PORT}`);
});