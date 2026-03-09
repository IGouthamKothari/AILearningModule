
'use server';

import { z } from 'zod';
import bcrypt from 'bcryptjs';
import db from '@/lib/db';
import { redirect } from 'next/navigation';

const RegisterSchema = z.object({
    email: z.string().email(),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    name: z.string().min(2, 'Name must be at least 2 characters'),
    role: z.enum(['STUDENT', 'MENTOR']),
});

export async function registerUser(prevState: any, formData: FormData) {
    const validatedFields = RegisterSchema.safeParse(Object.fromEntries(formData));

    if (!validatedFields.success) {
        return {
            errors: validatedFields.error.flatten().fieldErrors,
            message: 'Missing Fields. Failed to Register.',
        };
    }

    const { email, password, name, role } = validatedFields.data;
    const hashedPassword = await bcrypt.hash(password, 10);

    try {
        await db.user.create({
            data: {
                email,
                password: hashedPassword,
                name,
                role,
            },
        });
    } catch (error) {
        return { message: 'Database Error: Failed to Create User.' };
    }

    redirect('/login');
}
