import "dotenv/config";
import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "../src/config/prisma.js";
import { buildSchedule } from "../src/domain/finance.js";

// Datos demostrativos, deterministas e idempotentes. No elimina ni actualiza registros existentes.
// No crea un ADMIN ni modifica credenciales: el administrador se gestiona con admin:bootstrap.
// La política de crédito queda INACTIVA y rotulada como DEMO: no representa aprobación institucional.
// No se inventa una política de reestructuración: sus parámetros deben proceder de una definición aprobada.

const DEMO_PASSWORD = process.env.DEMO_SEED_PASSWORD || "DemoMicrocredito2026!";
const DEMO_PREFIX = "DEMO-";
const now = new Date();
const daysAgo = (days) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
const monthsAgo = (months) => {
  const date = new Date(now);
  date.setUTCMonth(date.getUTCMonth() - months);
  return date;
};
const hashToken = (token) => createHash("sha256").update(token).digest("hex");

if (process.env.NODE_ENV === "production") {
  throw new Error("El seed demostrativo está bloqueado en NODE_ENV=production.");
}
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL no está configurada. No se ejecutó ninguna operación.");
}

const actors = [
  { firstName: "Demo", lastName: "Oficial Uno", email: "demo.oficial1@microcredito.local", role: "CREDIT_OFFICER" },
  { firstName: "Demo", lastName: "Oficial Dos", email: "demo.oficial2@microcredito.local", role: "CREDIT_OFFICER" },
  { firstName: "Demo", lastName: "Analista Riesgo", email: "demo.riesgo@microcredito.local", role: "analista_riesgo" },
  { firstName: "Demo", lastName: "Administrativo", email: "demo.administrativo@microcredito.local", role: "administrativo" },
  { firstName: "Demo", lastName: "Comite Supervisor", email: "demo.comite@microcredito.local", role: "comite_supervisor" }
];

const applicants = [
  {
    key: "001", documentType: "CC", documentNumber: "9900000001", firstName: "Lucía", lastName: "Ramírez Demo",
    birthDate: new Date("1990-04-12T00:00:00.000Z"), email: "lucia.demo@microcredito.local", phone: "3000000001",
    address: "Calle demostrativa 10", municipality: "Manizales", residenceZone: "urbana",
    occupation: "Comerciante", activityDuration: "1-3", monthlyIncome: 4200000, monthlyExpenses: 1900000,
    dependents: 2, hasExistingDebts: false, monthlyDebtPayments: 0
  },
  {
    key: "002", documentType: "CC", documentNumber: "9900000002", firstName: "Jorge", lastName: "Mendoza Demo",
    birthDate: new Date("1985-08-21T00:00:00.000Z"), email: "jorge.demo@microcredito.local", phone: "3000000002",
    address: "Carrera demostrativa 20", municipality: "Manizales", residenceZone: "urbana",
    occupation: "Carpintero", activityDuration: "mas-3", monthlyIncome: 3600000, monthlyExpenses: 1700000,
    dependents: 1, hasExistingDebts: true, monthlyDebtPayments: 250000
  },
  {
    key: "003", documentType: "CC", documentNumber: "9900000003", firstName: "Diana", lastName: "Torres Demo",
    birthDate: new Date("1994-02-03T00:00:00.000Z"), email: "diana.demo@microcredito.local", phone: "3000000003",
    address: "Vereda demostrativa 3", municipality: "Villamaría", residenceZone: "rural",
    occupation: "Productora agrícola", activityDuration: "1-3", monthlyIncome: 5100000, monthlyExpenses: 2300000,
    dependents: 3, hasExistingDebts: false, monthlyDebtPayments: 0
  }
];

const applicationCases = [
  { number: "MC-DEMO-2026-0001", applicantKey: "001", amount: 3500000, term: 12, purpose: "negocio", status: "UNDER_REVIEW", officer: 0 },
  { number: "MC-DEMO-2026-0002", applicantKey: "002", amount: 2200000, term: 10, purpose: "herramientas", status: "REJECTED", officer: 0 },
  { number: "MC-DEMO-2026-0003", applicantKey: "003", amount: 4800000, term: 18, purpose: "negocio", status: "APPROVED", officer: 1 }
];

const counts = { users: 0, applicants: 0, applications: 0, evaluations: 0, decisions: 0, reconsiderations: 0, loans: 0, schedules: 0, payments: 0, alerts: 0, collectionActions: 0 };

async function ensureAudit(actorId, action, entityType, entityId, description, metadata) {
  const exists = await prisma.auditLog.findFirst({ where: { action, entityType, entityId } });
  if (!exists) await prisma.auditLog.create({ data: { actorId, action, entityType, entityId, description, metadata } });
}

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const users = {};
  for (const actor of actors) {
    const existing = await prisma.user.findUnique({ where: { email: actor.email } });
    const user = existing ?? await prisma.user.create({ data: { ...actor, passwordHash, active: true } });
    users[actor.role === "CREDIT_OFFICER" ? (actor.email.includes("oficial1") ? "officer1" : "officer2") : actor.role] = user;
    if (!existing) counts.users += 1;
  }

  // Política de referencia exclusivamente demostrativa: inactiva para que nunca habilite evaluaciones reales.
  const demoPolicy = await prisma.creditPolicy.upsert({
    where: { name_version: { name: "DEMO - Política académica inactiva", version: 1 } },
    update: {},
    create: {
      name: "DEMO - Política académica inactiva", version: 1,
      description: "Registro demostrativo. No constituye política aprobada por la institución.",
      minimumAge: 18, maximumAmount: 10000000, maximumTermMonths: 24, maxDebtRatio: 0.4,
      annualInterestRate: 24, maximumSimultaneousLoans: 1,
      allowedPurposes: ["negocio", "herramientas", "estudio", "hogar", "otro"],
      requireVerifiedResidence: true, approvalReference: "DEMO-NO-VALIDO",
      approvalDate: daysAgo(30), effectiveFrom: daysAgo(29), active: false
    }
  });

  const applicantByKey = {};
  for (const data of applicants) {
    const { key, ...record } = data;
    const existing = await prisma.applicant.findUnique({ where: { documentNumber: record.documentNumber } });
    const applicant = existing ?? await prisma.applicant.create({ data: record });
    applicantByKey[key] = applicant;
    if (!existing) counts.applicants += 1;
  }

  const applicationByNumber = {};
  for (const item of applicationCases) {
    const applicant = applicantByKey[item.applicantKey];
    const officer = item.officer === 0 ? users.officer1 : users.officer2;
    const existing = await prisma.loanApplication.findUnique({ where: { applicationNumber: item.number } });
    const application = existing ?? await prisma.loanApplication.create({
      data: {
        applicationNumber: item.number, applicantId: applicant.id,
        assignedOfficerId: officer.id, assignedAt: daysAgo(12),
        requestedAmount: item.amount, requestedTerm: item.term, purpose: item.purpose, status: item.status,
        createdAt: daysAgo(14)
      }
    });
    applicationByNumber[item.number] = { application, applicant, officer };
    if (!existing) counts.applications += 1;

    await prisma.applicationApplicantSnapshot.upsert({
      where: { applicationId: application.id },
      update: {},
      create: {
        applicationId: application.id, documentType: applicant.documentType, documentNumber: applicant.documentNumber,
        firstName: applicant.firstName, lastName: applicant.lastName, birthDate: applicant.birthDate,
        phone: applicant.phone, address: applicant.address, municipality: applicant.municipality,
        residenceZone: applicant.residenceZone, occupation: applicant.occupation, activityDuration: applicant.activityDuration,
        monthlyIncome: applicant.monthlyIncome, monthlyExpenses: applicant.monthlyExpenses,
        dependents: applicant.dependents, hasExistingDebts: applicant.hasExistingDebts,
        monthlyDebtPayments: applicant.monthlyDebtPayments
      }
    });

    const token = `DEMO-TRACKING-TOKEN-${item.applicantKey}-2026-ONLY-FOR-LOCAL-TESTING`;
    await prisma.applicationTrackingCredential.upsert({
      where: { applicationId: application.id },
      update: {},
      create: { applicationId: application.id, tokenHash: hashToken(token) }
    });
  }

  // La solicitud en revisión tiene residencia verificada para permitir probar evaluación manual.
  const reviewCase = applicationByNumber["MC-DEMO-2026-0001"];
  await prisma.applicationVerification.upsert({
    where: { applicationId: reviewCase.application.id },
    update: {},
    create: {
      applicationId: reviewCase.application.id, verified: true,
      notes: "Verificación demostrativa para pruebas locales.", verifiedById: reviewCase.officer.id
    }
  });

  // Evaluaciones históricas de demostración enlazadas a una política inactiva.
  // No se invoca el motor de elegibilidad ni se simula una política institucional vigente.
  for (const number of ["MC-DEMO-2026-0002", "MC-DEMO-2026-0003"]) {
    const { application, applicant } = applicationByNumber[number];
    const exists = await prisma.riskEvaluation.findFirst({ where: { applicationId: application.id, policyId: demoPolicy.id } });
    if (!exists) {
      await prisma.riskEvaluation.create({
        data: {
          applicationId: application.id, policyId: demoPolicy.id,
          monthlyIncome: applicant.monthlyIncome, monthlyExpenses: applicant.monthlyExpenses,
          existingObligations: applicant.monthlyDebtPayments,
          estimatedInstallment: number.endsWith("0003") ? 320000 : 260000,
          debtToIncomeRatio: number.endsWith("0003") ? 0.51 : 0.56,
          indicators: { demo: true, note: "Indicadores ilustrativos; no constituyen evaluación vigente." },
          result: "MANUAL_REVIEW",
          observations: "Registro histórico de demostración. Requiere evaluación real con política vigente."
        }
      });
      counts.evaluations += 1;
    }
  }

  const rejected = applicationByNumber["MC-DEMO-2026-0002"];
  let rejectedDecision = await prisma.loanDecision.findFirst({ where: { applicationId: rejected.application.id } });
  if (!rejectedDecision) {
    rejectedDecision = await prisma.loanDecision.create({
      data: {
        applicationId: rejected.application.id, officerId: rejected.officer.id,
        outcome: "REJECTED", justification: "Decisión demostrativa para probar el flujo de reconsideración.",
        decidedAt: daysAgo(8)
      }
    });
    counts.decisions += 1;
  }
  const reconsiderationExists = await prisma.reconsideration.findUnique({ where: { applicationId: rejected.application.id } });
  if (!reconsiderationExists) {
    await prisma.reconsideration.create({
      data: {
        applicationId: rejected.application.id, originalDecisionId: rejectedDecision.id,
        originalOfficerId: rejected.officer.id, assignedOfficerId: users.officer2.id,
        applicantMessage: "Aporto información adicional sobre mis ingresos y la continuidad de mi actividad económica para solicitar una nueva revisión de la decisión.",
        status: "PENDING_REVIEW", submittedAt: daysAgo(3)
      }
    });
    counts.reconsiderations += 1;
  }

  const approved = applicationByNumber["MC-DEMO-2026-0003"];
  let approvedDecision = await prisma.loanDecision.findFirst({ where: { applicationId: approved.application.id } });
  if (!approvedDecision) {
    approvedDecision = await prisma.loanDecision.create({
      data: {
        applicationId: approved.application.id, officerId: approved.officer.id,
        outcome: "APPROVED", justification: "Decisión demostrativa para disponer de un expediente aprobado de prueba.",
        decidedAt: daysAgo(6)
      }
    });
    counts.decisions += 1;
  }

  const loanNumber = "LN-DEMO-2026-0001";
  let loan = await prisma.loan.findUnique({ where: { loanNumber } });
  if (!loan) {
    const disbursementDate = monthsAgo(7);
    loan = await prisma.loan.create({
      data: {
        loanNumber, applicationId: approved.application.id, principal: approved.application.requestedAmount,
        annualRate: 24, termMonths: approved.application.requestedTerm,
        status: "ACTIVE", disbursementDate
      }
    });
    counts.loans += 1;
  }

  const disbursementDate = loan.disbursementDate ?? monthsAgo(7);
  const generatedSchedule = buildSchedule({
    principal: loan.principal, annualRatePercent: loan.annualRate,
    termMonths: loan.termMonths, disbursementDate
  });
  for (const row of generatedSchedule) {
    const existing = await prisma.paymentSchedule.findFirst({
      where: { loanId: loan.id, scheduleVersion: 1, installment: row.installment }
    });
    if (!existing) {
      await prisma.paymentSchedule.create({ data: { loanId: loan.id, ...row, scheduleVersion: 1, isCurrent: true } });
      counts.schedules += 1;
    }
  }

  const firstInstallment = await prisma.paymentSchedule.findFirst({
    where: { loanId: loan.id, scheduleVersion: 1, installment: 1 }
  });
  if (firstInstallment && !(await prisma.payment.findFirst({ where: { loanId: loan.id, reference: "DEMO-PAYMENT-001" } }))) {
    const paid = Math.min(firstInstallment.totalDue, Math.max(1, Math.round(firstInstallment.totalDue * 0.5)));
    await prisma.paymentSchedule.update({
      where: { id: firstInstallment.id },
      data: { paidAmount: paid, status: "PARTIALLY_PAID" }
    });
    await prisma.payment.create({
      data: {
        loanId: loan.id, amount: paid, paymentDate: firstInstallment.dueDate,
        reference: "DEMO-PAYMENT-001", notes: "Pago parcial demostrativo.",
        status: "CONFIRMED", recordedById: users.administrativo.id,
        allocations: [{ scheduleId: firstInstallment.id, installment: 1, applied: paid }]
      }
    });
    counts.payments += 1;
  }

  const overdueSchedule = await prisma.paymentSchedule.findFirst({
    where: { loanId: loan.id, isCurrent: true, installment: { gt: 1 }, dueDate: { lt: now } },
    orderBy: { installment: "asc" }
  });
  if (overdueSchedule) {
    await prisma.paymentSchedule.updateMany({
      where: { id: overdueSchedule.id, status: "PENDING" }, data: { status: "OVERDUE" }
    });
    const alertExists = await prisma.alert.findFirst({
      where: { scheduleId: overdueSchedule.id, type: "DEMO_OVERDUE", referenceDate: overdueSchedule.dueDate }
    });
    if (!alertExists) {
      await prisma.alert.create({
        data: {
          loanId: loan.id, scheduleId: overdueSchedule.id, type: "DEMO_OVERDUE",
          referenceDate: overdueSchedule.dueDate, daysOffset: Math.max(1, Math.floor((now - overdueSchedule.dueDate) / 86400000)),
          title: "Alerta demostrativa de mora", message: "Registro de prueba; verificar clasificación con el monitor de mora."
        }
      });
      counts.alerts += 1;
    }
    if (!(await prisma.collectionAction.findFirst({ where: { loanId: loan.id, description: "Gestión demostrativa de contacto inicial." } }))) {
      await prisma.collectionAction.create({
        data: {
          loanId: loan.id, description: "Gestión demostrativa de contacto inicial.",
          result: "Registro de prueba", performedAt: daysAgo(1), recordedById: users.administrativo.id
        }
      });
      counts.collectionActions += 1;
    }
  }

  await ensureAudit(null, "DEMO_SEED_EXECUTED", "DemoDataset", "microcredito-demo-v1",
    "Datos demostrativos idempotentes preparados para pruebas locales.",
    { counts, generatedAt: now.toISOString() });

  console.log("\nSeed demostrativo completado (no destructivo).");
  console.table(counts);
  console.log("\nUsuarios funcionales (contraseña inicial común solo para registros demo nuevos):");
  for (const actor of actors) console.log(`- ${actor.role}: ${actor.email}`);
  console.log(`Contraseña demo: ${DEMO_PASSWORD}`);
  console.log("\nSolicitudes de prueba:");
  console.log("- MC-DEMO-2026-0001: UNDER_REVIEW");
  console.log("- MC-DEMO-2026-0002: REJECTED + reconsideración pendiente");
  console.log("- MC-DEMO-2026-0003: APPROVED + préstamo activo, cronograma, pago parcial y mora demostrativa");
  console.log("\nNo se creó una política de reestructuración porque sus parámetros deben proceder de una definición aprobada por el PO.");
  console.log("Las cuentas existentes no se modificaron. Cambia DEMO_SEED_PASSWORD antes de ejecutar si necesitas otra contraseña para usuarios demo nuevos.");
}

main()
  .catch((error) => {
    console.error("No se pudo completar el seed demostrativo:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
