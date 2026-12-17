import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { Student } from '../types/student.ts';

const dataFilePath = fileURLToPath(
    new URL('../../data/students.json', import.meta.url)
);

// Read Student Data
export async function getAllStudents(): Promise<Student[]> {
    const data = await readFile(dataFilePath, 'utf-8');

    return JSON.parse(data) as Student[];
}

// Save Student Data
export async function saveStudents(students: Student[]): Promise<void> {
    await writeFile(
        dataFilePath,
        JSON.stringify(students, null, 2),
        'utf-8'
    );
}

// Add New Student
export async function addStudent(
    studentData: Omit<Student, 'id'>
): Promise<Student> {
    const students = await getAllStudents();

    const newId = students.length > 0
        ? Math.max(...students.map(student => student.id)) + 1
        : 1;

    const newStudent: Student = {
        id: newId,
        ...studentData
    };

    students.push(newStudent);

    await saveStudents(students);

    return newStudent;
}

// Update Student
export async function updateStudent(
    id: number,
    studentData: Omit<Student, 'id'>
): Promise<Student | null> {
    const students = await getAllStudents();

    const studentIndex = students.findIndex(
        student => student.id === id
    );

    if (studentIndex === -1) {
        return null;
    }

    const updatedStudent: Student = {
        id,
        ...studentData
    };

    students[studentIndex] = updatedStudent;

    await saveStudents(students);

    return updatedStudent;
}

// Delete Student
export async function deleteStudent(
    id: number
): Promise<boolean> {
    const students = await getAllStudents();

    const studentIndex = students.findIndex(
        student => student.id === id
    );

    if (studentIndex === -1) {
        return false;
    }

    students.splice(studentIndex, 1);

    await saveStudents(students);

    return true;
}

// Search and Filter Students
export async function searchStudents(
    search: string,
    grade: string
): Promise<Student[]> {

    const students = await getAllStudents();

    const searchText = search.toLowerCase();

    const filteredStudents = students.filter(student => {

        const matchesSearch =
            student.name.toLowerCase().includes(searchText) ||
            student.email.toLowerCase().includes(searchText);

        const matchesGrade =
            grade === '' || student.grade === grade;

        return matchesSearch && matchesGrade;
    });

    return filteredStudents;
}

// Dashboard Statistics
export async function getDashboardStats() {
    const students = await getAllStudents();

    const totalStudents = students.length;

    const grade1Students = students.filter(
        student => student.grade === 'Grade 1'
    ).length;

    const grade2Students = students.filter(
        student => student.grade === 'Grade 2'
    ).length;

    const grade3Students = students.filter(
        student => student.grade === 'Grade 3'
    ).length;

    const grade4Students = students.filter(
        student => student.grade === 'Grade 4'
    ).length;

    const grade5Students = students.filter(
        student => student.grade === 'Grade 5'
    ).length;

    const grade6Students = students.filter(
        student => student.grade === 'Grade 6'
    ).length;

    const grade7Students = students.filter(
        student => student.grade === 'Grade 7'
    ).length;

    const grade8Students = students.filter(
        student => student.grade === 'Grade 8'
    ).length;

    const grade9Students = students.filter(
        student => student.grade === 'Grade 9'
    ).length;

    const grade10Students = students.filter(
        student => student.grade === 'Grade 10'
    ).length;

    const grade11Students = students.filter(
        student => student.grade === 'Grade 11'
    ).length;

    const grade12Students = students.filter(
        student => student.grade === 'Grade 12'
    ).length;

    const recentStudents = [...students]
        .sort((a, b) => b.id - a.id)
        .slice(0, 5);

    return {
        totalStudents,
        grade1Students,
        grade2Students,
        grade3Students,
        grade4Students,
        grade5Students,
        grade6Students,
        grade7Students,
        grade8Students,
        grade9Students,
        grade10Students,
        grade11Students,
        grade12Students,
        recentStudents
    };
}

// Alternative for study only. Existing routes still use getDashboardStats().
export async function getDashboardStatsWithMap() {
    const students = await getAllStudents();
    const grades = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

    // Count each student once, rather than filtering the array twelve times.
    const countsByGrade: Record<string, number> = {};
    for (const student of students) {
        countsByGrade[student.grade] = (countsByGrade[student.grade] ?? 0) + 1;
    }

    // map() turns grade numbers into [field name, count] pairs.
    // Object.fromEntries() turns those pairs into the original dashboard shape.
    const gradeStats = Object.fromEntries(
        grades.map(grade => [
            `grade${grade}Students`,
            countsByGrade[`Grade ${grade}`] ?? 0
        ])
    ) as Record<`grade${typeof grades[number]}Students`, number>;

    return {
        totalStudents: students.length,
        ...gradeStats,
        recentStudents: [...students].sort((a, b) => b.id - a.id).slice(0, 5)
    };
}

// Pagination Students
export async function getPaginatedStudents(
    students: Student[],
    page: number,
    limit: number
) {
    const totalStudents = students.length;

    const totalPages = Math.ceil(totalStudents / limit);

    const currentPage = Math.min(
        Math.max(page, 1),
        Math.max(totalPages, 1)
    );

    const startIndex = (currentPage - 1) * limit;

    const paginatedStudents = students.slice(
        startIndex,
        startIndex + limit
    );

    return {
        students: paginatedStudents,
        currentPage,
        totalPages,
        totalStudents,
        limit
    };
}
