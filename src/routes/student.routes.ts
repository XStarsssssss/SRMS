
import { Router } from 'express';

import {
    getAllStudents,
    addStudent,
    updateStudent,
    deleteStudent,
    searchStudents,
    getPaginatedStudents,
    getDashboardStats
} from '../services/student.service.ts';

export const studentRouter = Router();

studentRouter.use((req, res, next) => {
    if (req.method === 'POST') {
        const override = req.body?._method;

        if (override === 'PUT' || override === 'DELETE') {
            req.method = override;
        }
    }

    next();
});

// Get All Students , Search and Pagination
studentRouter.get('/', async (req, res, next) => {
    try {
        const search = typeof req.query.search === 'string'
            ? req.query.search.trim()
            : '';

        const grade = typeof req.query.grade === 'string'
            ? req.query.grade
            : '';

        const page = typeof req.query.page === 'string'
            ? Math.max(1, parseInt(req.query.page, 10) || 1)
            : 1;

        const filteredStudents = await searchStudents(search, grade);

        const result = await getPaginatedStudents(
            filteredStudents,
            page,
            10
        );

        const stats = await getDashboardStats();

        res.render('students-list', {
            title: 'Student Record Management System',
            students: result.students,
            search,
            selectedGrade: grade,
            currentPage: result.currentPage,
            totalPages: result.totalPages,
            totalResults: result.totalStudents,
            ...stats
        });

    } catch (error) {
        next(error);
    }
});

// GET Add Student Page
studentRouter.get('/add', (req, res) => {
    res.render('student-add', {
        title: 'Add New Student'
    });
});

// Add New Student
studentRouter.post('/add', async (req, res, next) => {
    try {
        const { name, email, grade } = req.body;

        if (
            typeof name !== 'string' ||
            typeof email !== 'string' ||
            typeof grade !== 'string' ||
            !name.trim() ||
            !email.trim() ||
            !grade.trim()
        ) {
            return res.status(400).send('Invalid student information');
        }

        await addStudent({
            name: name.trim(),
            email: email.trim(),
            grade: grade.trim()
        });

        res.redirect('/students');
    } catch (error) {
        next(error);
    }
});

// GET Edit Student Page
studentRouter.get('/:id/edit', async (req, res, next) => {
    try {
        const id = Number(req.params.id);

        const students = await getAllStudents();

        const student = students.find(
            student => student.id === id
        );

        if (!student) {
            return res.status(404).send('Student not found');
        }

        res.render('student-edit', {
            title: 'Edit Student',
            student
        });

    } catch (error) {
        next(error);
    }
});

// GET Student Details
studentRouter.get('/:id', async (req, res, next) => {
    try {
        const id = Number(req.params.id);

        const students = await getAllStudents();

        const student = students.find(
            student => student.id === id
        );

        if (!student) {
            return res.status(404).send('Student not found');
        }

        res.render('student-detail', {
            title: 'Student Details',
            student
        });

    } catch (error) {
        next(error);
    }
});

// PUT Update Student
studentRouter.put('/:id', async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const { name, email, grade } = req.body;

        if (
            !Number.isInteger(id) ||
            id <= 0 ||
            typeof name !== 'string' ||
            typeof email !== 'string' ||
            typeof grade !== 'string' ||
            !name.trim() ||
            !email.trim() ||
            !grade.trim()
        ) {
            return res.status(400).send('Invalid student information');
        }

        const updatedStudent = await updateStudent(id, {
            name: name.trim(),
            email: email.trim(),
            grade: grade.trim()
        });

        if (!updatedStudent) {
            return res.status(404).send('Student not found');
        }

        res.redirect('/students');

    } catch (error) {
        next(error);
    }
});

// DELETE Student
studentRouter.delete('/:id', async (req, res, next) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).send('Invalid student ID');
        }

        const deleted = await deleteStudent(id);

        if (!deleted) {
            return res.status(404).send('Student not found');
        }

        res.redirect('/students');

    } catch (error) {
        next(error);
    }
});


