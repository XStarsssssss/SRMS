import { readFile, writeFile } from 'node:fs/promises';
import { grades, type Student, type StudentInput } from '../types/student.ts';

// This version is independent of src/. Both versions use the same JSON format.
export function createStudentService(dataFilePath: string) {
    let pendingWrite: Promise<unknown> = Promise.resolve();

    async function load(): Promise<Student[]> {
        return JSON.parse(await readFile(dataFilePath, 'utf8')) as Student[];
    }

    async function getAllStudents(): Promise<Student[]> {
        await pendingWrite;
        return load();
    }

    // Serialize writes within this server so simultaneous AJAX submissions do not
    // both read an old snapshot and overwrite each other's changes.
    function change<T>(mutate: (students: Student[]) => T): Promise<T> {
        const operation = pendingWrite.then(async () => {
            const students = await load();
            const result = mutate(students);
            if (result !== null) {
                await writeFile(dataFilePath, JSON.stringify(students, null, 2), 'utf8');
            }
            return result;
        });
        pendingWrite = operation.catch(() => undefined);
        return operation;
    }

    return {
        getAllStudents,

        async searchStudents(search: string, grade: string, page: number) {
            const students = await getAllStudents();
            const text = search.toLowerCase();
            const matches = students.filter(
                (student) =>
                    (!grade || student.grade === grade) &&
                    (student.name.toLowerCase().includes(text) ||
                        student.email.toLowerCase().includes(text))
            );
            const limit = 10;
            const totalPages = Math.max(1, Math.ceil(matches.length / limit));
            const currentPage = Math.min(page, totalPages);
            return {
                data: matches.slice((currentPage - 1) * limit, currentPage * limit),
                pagination: { page: currentPage, totalPages, total: matches.length, limit },
                filters: { search, grade }
            };
        },

        async getStudent(id: number): Promise<Student | null> {
            return (await getAllStudents()).find((student) => student.id === id) ?? null;
        },

        addStudent(input: StudentInput): Promise<Student> {
            return change((students) => {
                const id =
                    students.reduce((largest, student) => Math.max(largest, student.id), 0) + 1;
                const student = { id, ...input };
                students.push(student);
                return student;
            });
        },

        updateStudent(id: number, input: StudentInput): Promise<Student | null> {
            return change((students) => {
                const index = students.findIndex((student) => student.id === id);
                if (index === -1) return null;
                const student = { id, ...input };
                students[index] = student;
                return student;
            });
        },

        deleteStudent(id: number): Promise<Student | null> {
            return change((students) => {
                const index = students.findIndex((student) => student.id === id);
                if (index === -1) return null;
                return students.splice(index, 1)[0];
            });
        },

        async getDashboardStats() {
            const students = await getAllStudents();
            const counts = new Map<string, number>();
            for (const student of students)
                counts.set(student.grade, (counts.get(student.grade) ?? 0) + 1);
            return {
                totalStudents: students.length,
                grades: grades.map((grade) => ({ grade, count: counts.get(grade) ?? 0 })),
                recentStudents: [...students].sort((a, b) => b.id - a.id).slice(0, 5)
            };
        }
    };
}

export type StudentService = ReturnType<typeof createStudentService>;
