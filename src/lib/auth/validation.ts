import { z } from "zod";

const emailSchema = z
  .string({ error: "Enter a valid email address." })
  .trim()
  .max(254, "Email address is too long.")
  .pipe(z.email({ error: "Enter a valid email address." }))
  .transform((email) => email.toLowerCase());

const passwordSchema = z
  .string({ error: "Enter your password." })
  .min(1, "Enter your password.")
  .refine((password) => new TextEncoder().encode(password).length <= 72, {
    error: "Password is too long.",
  });

const registrationPasswordSchema = z
  .string({ error: "Use at least 8 characters." })
  .min(8, "Use at least 8 characters.")
  .refine((password) => /\S/.test(password), {
    error: "Password cannot contain only spaces.",
  })
  .refine((password) => new TextEncoder().encode(password).length <= 72, {
    error: "Password is too long.",
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export const registrationSchema = z
  .object({
    name: z
      .string({ error: "Enter your name." })
      .trim()
      .min(2, "Enter your name.")
      .max(80, "Name is too long."),
    email: emailSchema,
    password: registrationPasswordSchema,
    confirmPassword: z
      .string({ error: "Confirm your password." })
      .min(1, "Confirm your password."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    error: "Passwords do not match.",
  });

export type LoginInput = z.input<typeof loginSchema>;
export type RegistrationInput = z.input<typeof registrationSchema>;
