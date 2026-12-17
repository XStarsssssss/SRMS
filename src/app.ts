import express from 'express';
import { fileURLToPath } from 'node:url';
import { studentRouter } from './routes/student.routes.ts';
import { studentSearchApiRouter, studentSearchPageRouter } from './routes/student-search.routes.ts';

export const app = express();

app.set('view engine', 'ejs');

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(express.static('public'));

// Serve the full local jQuery build: the slim build does not include $.ajax().
app.get('/vendor/jquery.js', (_req, res) => {
    res.sendFile(fileURLToPath(new URL('../node_modules/jquery/dist/jquery.min.js', import.meta.url)));
});

app.get('/', (_req, res) => {
    res.redirect('/students');
});

app.get('/dashboard', (_req, res) => {
    res.redirect('/students');
});

app.use('/api/students', studentSearchApiRouter);
// /search must match before the existing /:id student-details route.
app.use('/students', studentSearchPageRouter, studentRouter);
