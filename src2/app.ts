import express, { type ErrorRequestHandler, type Response } from 'express';
import { fileURLToPath } from 'node:url';
import { studentDataFile } from './config.ts';
import { createStudentApi } from './routes/student.routes.ts';
import { createStudentService } from './services/student.service.ts';
import { grades } from './types/student.ts';
import { HttpError } from './validation.ts';

export function createApp(options: { dataFilePath?: string } = {}) {
    const app = express();
    const service = createStudentService(options.dataFilePath ?? studentDataFile);

    app.disable('x-powered-by');
    app.set('view engine', 'ejs');
    app.set('views', fileURLToPath(new URL('../views2/', import.meta.url)));
    app.use(express.json({ limit: '10kb' }));
    app.use(
        '/assets2',
        express.static(fileURLToPath(new URL('../views2/assets/', import.meta.url)))
    );
    app.get('/vendor/jquery.js', (_req, res) => {
        res.sendFile(
            fileURLToPath(new URL('../node_modules/jquery/dist/jquery.min.js', import.meta.url))
        );
    });
    app.get('/favicon.ico', (_req, res) => res.status(204).end());

    // All student URLs share one shell; jQuery opens the requested panel.
    function showStudentPage(res: Response, title: string, initialView = 'list', studentId = '') {
        res.render('students', {
            title,
            page: 'students',
            grades,
            initialView,
            studentId,
            loadedAt: new Date().toISOString()
        });
    }

    app.get(['/', '/dashboard'], (_req, res) => res.redirect('/students'));
    app.get('/jquery', (_req, res) =>
        res.render('jquery-examples', { title: 'jQuery examples', page: 'examples' })
    );
    app.get(['/students', '/students/search'], (_req, res) => {
        showStudentPage(res, 'Students');
    });
    app.get('/students/add', (_req, res) => {
        showStudentPage(res, 'Add student', 'add');
    });
    app.get('/students/:id/edit', (req, res) => {
        showStudentPage(res, 'Edit student', 'edit', req.params.id);
    });
    app.get('/students/:id', (req, res) => {
        showStudentPage(res, 'Student details', 'detail', req.params.id);
    });

    app.use('/api', createStudentApi(service));
    app.use((req, res) => {
        if (req.path === '/api' || req.path.startsWith('/api/')) {
            res.status(404).json({ error: { message: 'API route not found.' } });
            return;
        }
        res.status(404).render('not-found', { title: 'Page not found', page: '' });
    });

    const errors: ErrorRequestHandler = (error: unknown, _req, res, next) => {
        if (res.headersSent) {
            next(error);
            return;
        }
        if (error instanceof HttpError) {
            res.status(error.status).json({
                error: { message: error.message, fields: error.fields }
            });
            return;
        }
        if (error instanceof Error && 'type' in error && error.type === 'entity.parse.failed') {
            res.status(400).json({ error: { message: 'Request body must be valid JSON.' } });
            return;
        }
        if (error instanceof Error && 'status' in error && error.status === 413) {
            res.status(413).json({ error: { message: 'Request body is too large.' } });
            return;
        }
        console.error('Version 2 request failed:', error);
        res.status(500).json({
            error: { message: 'Could not complete the request. Please try again.' }
        });
    };
    app.use(errors);
    return app;
}
