export interface Student {
    id: number;
    name: string;
    email: string;
    grade: string;
}

export type StudentInput = Omit<Student, 'id'>;

export const grades = Array.from({ length: 12 }, (_, index) => `Grade ${index + 1}`);
