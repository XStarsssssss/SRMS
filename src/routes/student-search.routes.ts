import { Router } from 'express';
import { searchStudents, getPaginatedStudents } from '../services/student.service.ts';

export const studentSearchPageRouter = Router();
export const studentSearchApiRouter = Router();

// Render the page once. jQuery will request JSON and update only the results.
studentSearchPageRouter.get('/search', (_req, res) => {
    res.render('student-search', {
        title: 'Student Search | jQuery Lab',
        grades: Array.from({ length: 12 }, (_, index) => `Grade ${index + 1}`),
        loadedAt: new Date().toISOString()
    });
});

// GET /api/students/search?search=thant&grade=Grade%205&page=1
studentSearchApiRouter.get('/search', async (req, res) => {
    const search = req.query.search ?? '';
    const grade = req.query.grade ?? '';
    const pageText = req.query.page ?? '1';

    if (
        typeof search !== 'string' || search.trim().length > 100 ||
        typeof grade !== 'string' ||
        (grade !== '' && !/^Grade ([1-9]|1[0-2])$/.test(grade)) ||
        typeof pageText !== 'string' || !/^[1-9]\d*$/.test(pageText) ||
        !Number.isSafeInteger(Number(pageText))
    ) {
        res.status(400).json({ error: {
            message: 'Use a search up to 100 characters, Grade 1–12 (or all grades), and a positive whole-number page.'
        } });
        return;
    }

    try {
        const students = await searchStudents(search.trim(), grade);
        const result = await getPaginatedStudents(students, Number(pageText), 10);

        res.set('Cache-Control', 'no-store');
        res.json({
            data: result.students,
            pagination: {
                page: result.currentPage,
                totalPages: Math.max(1, result.totalPages),
                total: result.totalStudents,
                limit: result.limit
            },
            filters: { search: search.trim(), grade }
        });
    } catch (error) {
        console.error('Student search failed:', error);
        res.status(500).json({ error: { message: 'Could not load students. Please try again.' } });
    }
});
