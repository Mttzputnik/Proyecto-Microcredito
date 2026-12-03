import { httpError } from "../utils/httpError.js";
import { matchesTrackingToken } from "./applicationTracking.service.js";
import { selectOfficerByWorkload } from "./applicationAssignment.service.js";
import { writeAudit } from "./audit.service.js";
import { storeReconsiderationDocuments, removeStoredDocuments, readStoredDocument } from "./documentStorage.service.js";

async function selectReconsiderationOfficer(tx, originalOfficerId) {
  const officers = await tx.user.findMany({
    where: { role: "CREDIT_OFFICER", active: true, id: { not: originalOfficerId } },
    select: { id: true, createdAt: true },
    orderBy: { createdAt: "asc" }
  });
  if (!officers.length) throw httpError(409, "No hay otro oficial activo disponible para reconsiderar esta solicitud.");

  const officerIds = officers.map((officer) => officer.id);
  const assignedApplications = await tx.loanApplication.findMany({
    where: { assignedOfficerId: { in: officerIds } },
    select: { assignedOfficerId: true, assignedAt: true, createdAt: true, status: true }
  });
  const selected = selectOfficerByWorkload(officers, assignedApplications);
  if (!selected) throw httpError(409, "No fue posible asignar un oficial diferente.");
  return selected.officer.id;
}

export async function submitReconsideration(prisma, { applicationNumber, accessToken, applicantMessage, documents = [] }) {
  const storedFiles = [];
  try {
    return await prisma.$transaction(async (tx) => {
      const application = await tx.loanApplication.findUnique({
        where: { applicationNumber },
        select: {
          id: true, status: true,
          trackingCredential: { select: { tokenHash: true, revokedAt: true } },
          decisions: {
            where: { outcome: "REJECTED" },
            orderBy: { decidedAt: "desc" },
            take: 1,
            select: { id: true, officerId: true }
          }
        }
      });

      if (!application?.trackingCredential ||
          application.trackingCredential.revokedAt ||
          !matchesTrackingToken(accessToken, application.trackingCredential.tokenHash)) {
        throw httpError(404, "No fue posible validar los datos de consulta.");
      }
      if (application.status !== "REJECTED" || !application.decisions.length) {
        throw httpError(409, "Solo se puede reconsiderar una solicitud que tenga una decisión de rechazo.");
      }
      const existing = await tx.reconsideration.findUnique({ where: { applicationId: application.id } });
      if (existing) throw httpError(409, "Esta solicitud ya utilizó su única reconsideración.");

      const originalDecision = application.decisions[0];
      const assignedOfficerId = await selectReconsiderationOfficer(tx, originalDecision.officerId);
      const stored = await storeReconsiderationDocuments(documents);
      storedFiles.push(...stored);
      const reconsideration = await tx.reconsideration.create({
        data: {
          applicationId: application.id,
          originalDecisionId: originalDecision.id,
          originalOfficerId: originalDecision.officerId,
          assignedOfficerId,
          applicantMessage: applicantMessage.trim(),
          status: "PENDING_REVIEW"
        },
        select: { id: true, status: true, submittedAt: true, assignedOfficerId: true }
      });

      if (stored.length) {
        await tx.reconsiderationDocument.createMany({
          data: stored.map(({ originalName, storedName, mimeType, size }) => ({
            reconsiderationId: reconsideration.id, originalName, storedName, mimeType, size
          }))
        });
      }

      await writeAudit(tx, {
        actorId: null,
        action: "APPLICATION_RECONSIDERATION_SUBMITTED",
        entityType: "LoanApplication",
        entityId: application.id,
        description: "El solicitante presentó la única reconsideración permitida.",
        metadata: { reconsiderationId: reconsideration.id, assignedOfficerId, documentCount: stored.length }
      });
      return { id: reconsideration.id, status: reconsideration.status, submittedAt: reconsideration.submittedAt, documentCount: stored.length };
    });
  } catch (error) {
    await removeStoredDocuments(storedFiles);
    if (error.code === "P2002") throw httpError(409, "Esta solicitud ya utilizó su única reconsideración.");
    throw error;
  }
}

export async function listAssignedReconsiderations(prisma, actor) {
  return prisma.reconsideration.findMany({
    where: { assignedOfficerId: actor.id, status: "PENDING_REVIEW" },
    orderBy: { submittedAt: "asc" },
    include: {
      documents: { select: { id: true, originalName: true, mimeType: true, size: true, uploadedAt: true } },
      application: {
        select: {
          id: true, applicationNumber: true, status: true, requestedAmount: true, requestedTerm: true, purpose: true,
          applicantSnapshot: { select: { firstName: true, lastName: true, documentType: true, documentNumber: true } },
          decisions: {
            where: { outcome: "REJECTED" }, orderBy: { decidedAt: "desc" }, take: 1,
            include: { officer: { select: { id: true, firstName: true, lastName: true } } }
          }
        }
      }
    }
  });
}

export async function decideReconsideration(prisma, { reconsiderationId, actor, outcome, justification }) {
  if (!["ACCEPTED", "UPHELD"].includes(outcome)) throw httpError(400, "El resultado de la reconsideración no es válido.");
  if (!justification?.trim() || justification.trim().length < 10) {
    throw httpError(400, "La decisión requiere una justificación de al menos 10 caracteres.");
  }

  return prisma.$transaction(async (tx) => {
    const reconsideration = await tx.reconsideration.findUnique({
      where: { id: reconsiderationId },
      select: { id: true, applicationId: true, originalOfficerId: true, assignedOfficerId: true, status: true }
    });
    if (!reconsideration || reconsideration.assignedOfficerId !== actor.id) {
      throw httpError(404, "Reconsideración no encontrada.");
    }
    if (actor.id === reconsideration.originalOfficerId) {
      throw httpError(403, "El oficial que tomó la decisión original no puede reconsiderarla.");
    }
    if (reconsideration.status !== "PENDING_REVIEW") {
      throw httpError(409, "La reconsideración ya fue resuelta.");
    }

    const decidedAt = new Date();
    const updated = await tx.reconsideration.updateMany({
      where: { id: reconsiderationId, status: "PENDING_REVIEW", assignedOfficerId: actor.id },
      data: { status: outcome, outcome, justification: justification.trim(), decidedAt }
    });
    if (updated.count !== 1) throw httpError(409, "La reconsideración cambió mientras se procesaba. Recarga e intenta de nuevo.");

    let applicationStatus = "REJECTED";
    if (outcome === "ACCEPTED") {
      const applicationUpdate = await tx.loanApplication.updateMany({
        where: { id: reconsideration.applicationId, status: "REJECTED" },
        data: { status: "UNDER_REVIEW", assignedOfficerId: actor.id, assignedAt: decidedAt }
      });
      if (applicationUpdate.count !== 1) {
        throw httpError(409, "La solicitud ya no está en estado rechazado y no pudo reactivarse. Recarga el expediente.");
      }
      applicationStatus = "UNDER_REVIEW";

      await writeAudit(tx, {
        actorId: actor.id,
        action: "APPLICATION_STATUS_CHANGED",
        entityType: "LoanApplication",
        entityId: reconsideration.applicationId,
        description: "La solicitud volvió a revisión tras aceptar la reconsideración.",
        metadata: { previousStatus: "REJECTED", newStatus: "UNDER_REVIEW", reconsiderationId, decidedAt: decidedAt.toISOString() }
      });
      await writeAudit(tx, {
        actorId: actor.id,
        action: "APPLICATION_REASSIGNED",
        entityType: "LoanApplication",
        entityId: reconsideration.applicationId,
        description: "La solicitud fue reasignada al oficial que aceptó la reconsideración.",
        metadata: { previousOfficerId: reconsideration.originalOfficerId, newOfficerId: actor.id, reconsiderationId, assignedAt: decidedAt.toISOString() }
      });
    }

    await writeAudit(tx, {
      actorId: actor.id,
      action: "APPLICATION_RECONSIDERATION_DECIDED",
      entityType: "LoanApplication",
      entityId: reconsideration.applicationId,
      description: `La reconsideración fue resuelta: ${outcome}.`,
      metadata: { reconsiderationId, outcome, justification: justification.trim(), decidedAt: decidedAt.toISOString(), applicationStatus }
    });
    return { id: reconsiderationId, applicationId: reconsideration.applicationId, status: outcome, applicationStatus, ...(outcome === "ACCEPTED" ? { assignedOfficerId: actor.id } : {}), decidedAt };
  });
}


export async function getAssignedReconsiderationDocument(prisma, { reconsiderationId, documentId, actorId }) {
  const document = await prisma.reconsiderationDocument.findUnique({
    where: { id: documentId },
    include: { reconsideration: { select: { id: true, assignedOfficerId: true } } }
  });
  if (!document || document.reconsiderationId !== reconsiderationId || document.reconsideration.assignedOfficerId !== actorId) {
    throw httpError(404, "Documento no encontrado.");
  }
  const content = await readStoredDocument(document.storedName);
  return { originalName: document.originalName, mimeType: document.mimeType, content };
}
