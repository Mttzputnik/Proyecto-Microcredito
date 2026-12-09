import { z } from "zod";
import { isObjectId } from "../utils/httpError.js";
const objectId = z.string().refine(isObjectId, "Identificador inválido.");
const allowedPurpose = z.enum(["negocio", "herramientas", "estudio", "hogar", "otro"]);
export const policySchema = z.object({
  name: z.string().trim().min(3).max(100),
  description: z.string().trim().max(500).optional(),
  minimumAge: z.number().int().min(0).max(120),
  maximumAmount: z.number().finite().positive(),
  maximumTermMonths: z.number().int().min(1).max(600),
  maxDebtRatio: z.number().gt(0).max(1, "Es una fracción: 0.4 significa 40 %."),
  annualInterestRate: z.number().min(0).max(100, "Es un porcentaje anual: 24 significa 24 %."),
  maximumSimultaneousLoans: z.number().int().min(0).max(100),
  minimumDelinquencyWaitDays: z.number().int().min(0).optional(),
  allowedPurposes: z.array(allowedPurpose).min(1),
  requireVerifiedResidence: z.boolean().default(true),
  approvalReference: z.string().trim().min(5).max(200),
  approvalDate: z.string().datetime(),
  effectiveFrom: z.string().datetime().optional()
}).strict();
export const evaluationSchema = z.object({ policyId: objectId.optional() }).strict();
export const residenceVerificationSchema = z.object({
  verified: z.boolean(),
  notes: z.string().trim().min(10).max(1000)
}).strict();
export const formalizeSchema = z.object({ applicationId: objectId }).strict();
export const disburseSchema = z.object({ disbursementDate: z.string().datetime().optional() }).strict();
export const paymentSchema = z.object({
  amount: z.number().int("El pago debe ser en pesos enteros.").positive().max(10_000_000_000),
  paymentDate: z.string().datetime().optional(),
  reference: z.string().trim().min(1).max(100).optional(),
  notes: z.string().trim().min(1).max(500).optional()
}).strict();
export const writeOffSchema = z.object({
  justification: z.string().trim().min(10, "La justificación debe tener al menos 10 caracteres.").max(2000)
}).strict();
export const listLoansQuery = z.object({
  status: z.enum(["PENDING_DISBURSEMENT", "ACTIVE", "PAID", "WRITTEN_OFF"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20)
});

export const collectionActionSchema = z.object({
  description: z.string().trim().min(10, "Describe la gestión realizada (mínimo 10 caracteres).").max(1000),
  result: z.string().trim().max(1000).optional()
}).strict();
