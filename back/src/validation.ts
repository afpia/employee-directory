import { z } from 'zod';

export const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email('Введите корректный email.')),
  password: z.string().min(8, 'Минимум 8 символов.').max(128, 'Максимум 128 символов.'),
});

function requiredText(maxLength: number) {
  return z
    .string()
    .trim()
    .min(1, 'Обязательное поле.')
    .max(maxLength, `Максимум ${maxLength} символов.`);
}

export const employeeSchema = z.object({
  fullName: requiredText(150),
  position: requiredText(100),
  department: requiredText(100),
});

export const filterSchema = z.object({
  search: z.string().trim().max(150).default(''),
  department: z.string().trim().max(100).default(''),
});
