import { z } from 'zod';

const required = (message: string) => z.string().trim().min(1, message).max(255, 'Najwyżej 255 znaków');

export const profileFields = {
  firstName: required('Podaj imię'),
  lastName: required('Podaj nazwisko'),
  email: z.string().trim().max(255, 'Najwyżej 255 znaków').regex(/^[A-Za-z0-9+_.-]+@[^@\s]+$/, 'Podaj poprawny adres email'),
  city: z.string().trim().max(255, 'Najwyżej 255 znaków'),
};

/** BCrypt reads at most 72 bytes, and Polish letters take two. */
export const newPassword = z.string()
  .refine((text) => [...text].length >= 8, 'Co najmniej 8 znaków')
  .refine((text) => new TextEncoder().encode(text).length <= 72, 'Hasło jest za długie');

export const profileSchema = z.object(profileFields);
export type ProfileForm = z.infer<typeof profileSchema>;
