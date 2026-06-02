import { z } from "zod";
import { OUTPUT_MODES } from "@/lib/output-modes";

const emailField = z
  .string()
  .email({ message: "Correo electrónico no válido" })
  .max(255, { message: "Correo demasiado largo" });

const passwordField = z
  .string()
  .min(8, { message: "La contraseña debe tener al menos 8 caracteres" })
  .max(128, { message: "Contraseña demasiado larga" });

export const loginSchema = z.object({
  email: emailField,
  password: passwordField,
});

export const setupSchema = z.object({
  name: z.string().min(2, { message: "El nombre debe tener al menos 2 caracteres" }).max(120),
  email: emailField,
  password: passwordField,
});

export const createUserSchema = z.object({
  name: z.string().min(2, { message: "El nombre debe tener al menos 2 caracteres" }).max(120),
  email: emailField,
  password: passwordField,
  role: z.enum(["admin", "user"]),
});

export const updateUserSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  email: emailField.optional(),
  role: z.enum(["admin", "user"]).optional(),
  status: z.enum(["active", "disabled"]).optional(),
  password: passwordField.optional(),
});

export const settingsSchema = z.object({
  openaiApiKey: z.string().min(10).max(256).optional().or(z.literal("")),
  defaultSourceLanguage: z.string().max(16).optional(),
  defaultTargetLanguage: z.string().max(16).optional(),
  allowedTargetLanguages: z.array(z.string().max(16)).optional(),
  allowUserLanguageSelection: z.boolean().optional(),
  maxActiveMinutesPerSession: z
    .number()
    .int({ message: "Debe ser un número entero" })
    .min(1, { message: "Mínimo 1 minuto" })
    .max(480, { message: "Máximo 480 minutos" })
    .optional(),
  allowOriginalAudioLocally: z.boolean().optional(),
  showDebugToAdmin: z.boolean().optional(),
  defaultOutputMode: z.enum(OUTPUT_MODES).optional(),
  allowedOutputModes: z.array(z.enum(OUTPUT_MODES)).optional(),
});

export const translationSessionSchema = z.object({
  targetLanguage: z.string().max(16).optional(),
  sourceLanguage: z.string().max(16).optional(),
  outputMode: z.enum(OUTPUT_MODES).optional(),
});

export const transcriptionSessionSchema = z.object({
  targetLanguage: z.string().max(16).optional(),
  sourceLanguage: z.string().max(16).optional(),
  outputMode: z.enum(OUTPUT_MODES).optional(),
  sessionId: z.string().min(1).optional(),
});

export const heartbeatSchema = z.object({
  activeSeconds: z
    .number()
    .int()
    .min(0, { message: "Valor no válido" })
    .max(60 * 60 * 12, { message: "Valor demasiado alto" }),
});
