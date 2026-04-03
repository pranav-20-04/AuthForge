import { z } from 'zod';

export const registerUserSchema = z.object({
    username: z.string().min(3, "Too Short").max(20, "Too Long"),
    email: z.string().email("Invalid Email"),
    password: z.string().min(2)
});


export const loginUserSchema = z.object({
    email: z.string().email("Invalid Email"),
    password: z.string().min(2)
});