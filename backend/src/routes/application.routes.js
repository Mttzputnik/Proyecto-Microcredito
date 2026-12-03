import { Router } from "express";
import { randomUUID } from "node:crypto";
import { createTrackingCredential, lookupApplicationTracking } from "../services/applicationTracking.service.js";
import { lookupPublicLoanPortal } from "../services/publicLoanPortal.service.js";
import { getOrCreateApplicantForSubmission } from "../services/applicantSubmission.service.js";
import { trackingLookupSchema } from "../validators/application.validator.js";
import { writeAudit } from "../services/audit.service.js";
import { prisma } from "../config/prisma.js";
import { applicationSchema } from "../validators/application.validator.js";
import { assignPendingApplications } from "../services/applicationAssignment.service.js";
import { applicationSubmissionRateLimit, trackingRateLimit } from "../middleware/rateLimit.js";

const router = Router();

// POST /api/solicitudes/seguimiento — consulta pública protegida por número de caso + token secreto.
// La respuesta contiene únicamente datos mínimos de seguimiento.
router.post("/seguimiento", trackingRateLimit, async (req, res, next) => {
  res.setHeader("Cache-Control", "no-store, private");
  res.setHeader("Pragma", "no-cache");
  const parsed = trackingLookupSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: "Los datos de consulta no son válidos." });
  }

  try {
    const data = await lookupApplicationTracking(prisma, parsed.data);
    return res.json({ success: true, data });
  } catch (error) {
    return next(error);
  }
});

// POST /api/solicitudes/seguimiento/prestamo — consulta financiera pública con la misma credencial privada.
// No expone datos personales ni detalles internos de pagos/auditoría.
router.post("/seguimiento/prestamo", trackingRateLimit, async (req, res, next) => {
  res.setHeader("Cache-Control", "no-store, private");
  res.setHeader("Pragma", "no-cache");
  const parsed = trackingLookupSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: "Los datos de consulta no son válidos." });
  }

  try {
    const data = await lookupPublicLoanPortal(prisma, parsed.data);
    return res.json({ success: true, data });
  } catch (error) {
    return next(error);
  }
});

router.post("/", applicationSubmissionRateLimit, async (req, res, next) => {
  const parsed = applicationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Los datos de la solicitud no son válidos.",
      details: parsed.error.issues.map(({ path, message }) => ({ field: path.join("."), message }))
    });
  }

  const { applicant: data, requestedAmount, requestedTerm, purpose } = parsed.data;
  const birthDate = new Date(data.birthDate);
  if (birthDate >= new Date()) {
    return res.status(400).json({ success: false, message: "La fecha de nacimiento debe estar en el pasado." });
  }

  try {
    const trackingCredential = createTrackingCredential();
    const application = await prisma.$transaction(async (tx) => {
      // Una solicitud pública nueva nunca actualiza el perfil existente.
      // Los datos enviados quedan asociados exclusivamente al snapshot del nuevo expediente.
      const applicantData = {
        documentType: data.documentType,
        documentNumber: data.documentNumber,
        firstName: data.firstName,
        lastName: data.lastName,
        birthDate,
        phone: data.phone,
        address: data.address,
        municipality: data.municipality,
        residenceZone: data.residenceZone,
        occupation: data.occupation,
        activityDuration: data.activityDuration,
        monthlyIncome: data.monthlyIncome,
        monthlyExpenses: data.monthlyExpenses,
        dependents: data.dependents,
        hasExistingDebts: data.hasExistingDebts,
        monthlyDebtPayments: data.monthlyDebtPayments
      };

      const applicant = await getOrCreateApplicantForSubmission(tx, applicantData);

      const applicationNumber = `MC-${new Date().getFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`;
      const created = await tx.loanApplication.create({
        data: { applicationNumber, applicantId: applicant.id, requestedAmount, requestedTerm, purpose, status: "PENDING_ASSIGNMENT" },
        select: {
          id: true,
          applicationNumber: true,
          requestedAmount: true,
          requestedTerm: true,
          purpose: true,
          status: true,
          createdAt: true
        }
      });

      // Snapshot inmutable de los datos que el solicitante declaró para ESTE expediente.
      await tx.applicationApplicantSnapshot.create({
        data: { applicationId: created.id, ...applicantData }
      });

      await tx.applicationTrackingCredential.create({
        data: { applicationId: created.id, tokenHash: trackingCredential.tokenHash }
      });
      await writeAudit(tx, {
        actorId: null,
        action: "APPLICATION_SUBMITTED",
        entityType: "LoanApplication",
        entityId: created.id,
        description: "El solicitante presentó una nueva solicitud de microcrédito.",
        metadata: { applicationNumber, requestedAmount, requestedTerm, purpose }
      });
      await writeAudit(tx, {
        actorId: null,
        action: "APPLICATION_TRACKING_CREDENTIAL_ISSUED",
        entityType: "LoanApplication",
        entityId: created.id,
        description: "Se emitió una credencial privada para consultar el estado de la solicitud."
      });

      // Se intenta asignar toda la cola pendiente, no solo el caso recién creado.
      // Si no hay oficiales activos, la solicitud conserva PENDING_ASSIGNMENT.
      await assignPendingApplications(tx);
      const current = await tx.loanApplication.findUnique({
        where: { id: created.id },
        select: { id: true, status: true, assignedOfficerId: true, assignedAt: true }
      });
      return { ...created, ...current, trackingToken: trackingCredential.token };
    });

    return res.status(201).json({
      success: true,
      message: application.status === "PENDING_ASSIGNMENT"
        ? "La solicitud fue recibida y quedó pendiente de asignación. Guarda el código privado de consulta; solo se muestra una vez."
        : "La solicitud fue recibida y asignada a un oficial de crédito. Guarda el código privado de consulta; solo se muestra una vez.",
      data: {
        applicationNumber: application.applicationNumber,
        status: application.status,
        createdAt: application.createdAt,
        trackingToken: application.trackingToken
      }
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({ success: false, message: "Ya existe un registro con ese documento. Intenta nuevamente." });
    }
    return next(error);
  }
});

export default router;
