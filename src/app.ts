import express from 'express';
import { studentRouter } from './routes/student.routes.ts';

export const app = express();

app.set('view engine', 'ejs');

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(express.static('public'));

app.get('/', (_req, res) => {
    res.redirect('/students');
});

app.get('/dashboard', (_req, res) => {
    res.redirect('/students');
});

app.use('/students', studentRouter);
