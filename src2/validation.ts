import { grades, type StudentInput } from './types/student.ts';

export class HttpError extends Error {
    constructor(
        public readonly status: number,
        message: string,
        public readonly fields?: Record<string, string>
    ) {
        super(message);
    }
}

export function readStudentId(value: string): number {
    const id = Number(value);
    if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(id)) {
        throw new HttpError(400, 'Student ID must be a positive whole number.');
    }
    return id;
}

export function readStudentInput(body: unknown): StudentInput {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        throw new HttpError(400, 'Send a student name, email, and grade.');
    }
    const input = body as Record<string, unknown>;
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const email = typeof input.email === 'string' ? input.email.trim() : '';
    const grade = typeof input.grade === 'string' ? input.grade : '';
    const fields: Record<string, string> = {};

    if (!name || name.length > 100) fields.name = 'Use a name from 1 to 100 characters.';
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        fields.email = 'Enter a valid email address.';
    }
    if (!grades.includes(grade)) fields.grade = 'Choose Grade 1 through Grade 12.';
    if (Object.keys(fields).length) {
        throw new HttpError(400, 'Please check the highlighted fields.', fields);
    }
    return { name, email, grade };
}

export function readSearchQuery(query: Record<string, unknown>) {
    const search = query.search ?? '';
    const grade = query.grade ?? '';
    const page = query.page ?? '1';
    if (
        typeof search !== 'string' ||
        search.trim().length > 100 ||
        typeof grade !== 'string' ||
        (grade !== '' && !grades.includes(grade)) ||
        typeof page !== 'string' ||
        !/^[1-9]\d*$/.test(page) ||
        !Number.isSafeInteger(Number(page))
    ) {
        throw new HttpError(
            400,
            'Use a search up to 100 characters, a valid grade, and a positive page.'
        );
    }
    return { search: search.trim(), grade, page: Number(page) };
}
