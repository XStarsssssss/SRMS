import { Router } from 'express';
import type { StudentService } from '../services/student.service.ts';
import { HttpError, readSearchQuery, readStudentId, readStudentInput } from '../validation.ts';

export function createStudentApi(service: StudentService) {
    const router = Router();
    router.use((_req, res, next) => {
        res.set('Cache-Control', 'no-store');
        next();
    });

    router.get('/dashboard', async (_req, res) => {
        res.json({ data: await service.getDashboardStats() });
    });

    // Register the literal /search path before the dynamic /:id path.
    router.get(['/students', '/students/search'], async (req, res) => {
        const { search, grade, page } = readSearchQuery(req.query);
        res.json(await service.searchStudents(search, grade, page));
    });

    router.get('/students/:id', async (req, res) => {
        const student = await service.getStudent(readStudentId(req.params.id));
        if (!student) throw new HttpError(404, 'Student not found.');
        res.json({ data: student });
    });

    router.post('/students', async (req, res) => {
        const student = await service.addStudent(readStudentInput(req.body));
        res.status(201)
            .location(`/api/students/${student.id}`)
            .json({ data: student, message: 'Student added.' });
    });

    router.put('/students/:id', async (req, res) => {
        const student = await service.updateStudent(
            readStudentId(req.params.id),
            readStudentInput(req.body)
        );
        if (!student) throw new HttpError(404, 'Student not found.');
        res.json({ data: student, message: 'Student updated.' });
    });

    router.delete('/students/:id', async (req, res) => {
        const student = await service.deleteStudent(readStudentId(req.params.id));
        if (!student) throw new HttpError(404, 'Student not found.');
        // A JSON response lets jQuery display the deleted student's name.
        res.json({ data: student, message: 'Student deleted.' });
    });

    return router;
}
