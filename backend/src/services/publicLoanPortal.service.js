import { matchesTrackingToken } from "./applicationTracking.service.js";
import { daysOverdue } from "../domain/arrears.js";
import { httpError } from "../utils/httpError.js";

const PAYABLE_STATUSES = new Set(["PENDING", "PARTIALLY_PAID", "OVERDUE"]);

const scheduleFields = {
  installment: true,
  scheduleVersion: true,
  isCurrent: true,
  dueDate: true,
  principal: true,
  interest: true,
  totalDue: true,
  paidAmount: true,
  status: true
};

/**
 * Public projection of a loan portfolio, authorized only by the private
 * tracking credential. Never returns applicant PII or internal record IDs.
 */
export async function lookupPublicLoanPortal(prisma, {
  applicationNumber,
  accessToken,
  now = () => new Date()
}) {
  const application = await prisma.loanApplication.findUnique({
    where: { applicationNumber },
    select: {
      id: true,
      applicationNumber: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      trackingCredential: { select: { tokenHash: true, revokedAt: true } },
      loan: {
        select: {
          loanNumber: true,
          principal: true,
          annualRate: true,
          termMonths: true,
          status: true,
          disbursementDate: true,
          paymentSchedules: {
            orderBy: [{ scheduleVersion: "desc" }, { installment: "asc" }],
            select: scheduleFields
          },
          payments: {
            where: { status: "CONFIRMED" },
            orderBy: { paymentDate: "desc" },
            select: { amount: true, paymentDate: true, status: true }
          }
        }
      }
    }
  });

  const credential = application?.trackingCredential;
  if (!credential || credential.revokedAt ||
      !matchesTrackingToken(accessToken, credential.tokenHash)) {
    throw httpError(404, "No fue posible validar los datos de consulta.");
  }

  await prisma.applicationTrackingCredential.update({
    where: { applicationId: application.id },
    data: { lastUsedAt: now() }
  });

  const publicApplication = {
    applicationNumber: application.applicationNumber,
    status: application.status,
    createdAt: application.createdAt,
    updatedAt: application.updatedAt
  };

  if (!application.loan) return { ...publicApplication, loan: null };

  const { loan } = application;
  const today = now();
  const currentSchedule = loan.paymentSchedules
    .filter((item) => item.isCurrent)
    .map((item) => {
      const outstanding = Math.max(0, item.totalDue - (item.paidAmount ?? 0));
      const overdueDays = outstanding > 0 ? Math.max(0, daysOverdue(item.dueDate, today)) : 0;
      return {
        installment: item.installment,
        dueDate: item.dueDate,
        principal: item.principal,
        interest: item.interest,
        totalDue: item.totalDue,
        paidAmount: item.paidAmount ?? 0,
        status: item.status,
        outstanding,
        overdueDays,
        displayStatus: overdueDays > 0 ? "OVERDUE" : item.status
      };
    });
  const historicalSchedules = loan.paymentSchedules.filter((item) => !item.isCurrent);
  const balance = currentSchedule.reduce((sum, item) => sum + item.outstanding, 0);
  const nextInstallment = currentSchedule.find((item) =>
    PAYABLE_STATUSES.has(item.status) && item.outstanding > 0
  );

  const historyByVersion = new Map();
  for (const item of historicalSchedules) {
    if (!historyByVersion.has(item.scheduleVersion)) {
      historyByVersion.set(item.scheduleVersion, []);
    }
    historyByVersion.get(item.scheduleVersion).push({
      installment: item.installment,
      dueDate: item.dueDate,
      principal: item.principal,
      interest: item.interest,
      totalDue: item.totalDue,
      paidAmount: item.paidAmount ?? 0,
      status: item.status
    });
  }

  return {
    ...publicApplication,
    loan: {
      loanNumber: loan.loanNumber,
      principal: loan.principal,
      annualRate: loan.annualRate,
      termMonths: loan.termMonths,
      status: loan.status,
      disbursementDate: loan.disbursementDate,
      balance,
      paidAmount: currentSchedule.reduce((sum, item) => sum + item.paidAmount, 0),
      nextInstallment: nextInstallment ? {
        installment: nextInstallment.installment,
        dueDate: nextInstallment.dueDate,
        outstanding: nextInstallment.outstanding,
        status: nextInstallment.displayStatus,
        overdueDays: nextInstallment.overdueDays
      } : null,
      schedule: currentSchedule,
      scheduleHistory: [...historyByVersion.entries()]
        .sort(([a], [b]) => b - a)
        .map(([version, installments]) => ({ version, installments })),
      payments: loan.payments
    }
  };
}
