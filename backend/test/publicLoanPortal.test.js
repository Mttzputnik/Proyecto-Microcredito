import test from "node:test";
import assert from "node:assert/strict";
import { createTrackingCredential } from "../src/services/applicationTracking.service.js";
import { lookupPublicLoanPortal } from "../src/services/publicLoanPortal.service.js";

function fixture({ loan = null } = {}) {
  const credential = createTrackingCredential();
  const application = {
    id: "a".repeat(24),
    applicationNumber: "MC-2026-AB12CD34",
    status: "APPROVED",
    createdAt: new Date("2026-11-01T10:00:00.000Z"),
    updatedAt: new Date("2026-11-20T10:00:00.000Z"),
    trackingCredential: { tokenHash: credential.tokenHash, revokedAt: null },
    loan
  };
  const calls = { updated: 0 };
  const prisma = {
    loanApplication: { findUnique: async () => application },
    applicationTrackingCredential: {
      update: async ({ where, data }) => {
        calls.updated += 1;
        assert.deepEqual(where, { applicationId: application.id });
        assert.ok(data.lastUsedAt instanceof Date);
      }
    }
  };
  return { credential, prisma, calls };
}

test("el portal público devuelve cronograma vigente, saldo, siguiente cuota e historial de pagos sin IDs internos", async () => {
  const paidAt = new Date("2026-11-15T12:00:00.000Z");
  const dueDate = new Date("2026-12-15T00:00:00.000Z");
  const paymentDate = new Date("2026-11-15T12:00:00.000Z");
  const { credential, prisma, calls } = fixture({
    loan: {
      loanNumber: "LN-2026-ABCD1234",
      principal: 1000000,
      annualRate: 0.2,
      termMonths: 2,
      status: "ACTIVE",
      disbursementDate: new Date("2026-10-15T00:00:00.000Z"),
      paymentSchedules: [
        {
          installment: 1, scheduleVersion: 2, isCurrent: true,
          dueDate: new Date("2026-11-15T00:00:00.000Z"), principal: 400000,
          interest: 10000, totalDue: 410000, balance: 600000, paidAmount: 410000,
          paidAt, status: "PAID"
        },
        {
          installment: 2, scheduleVersion: 2, isCurrent: true,
          dueDate, principal: 590000, interest: 10000, totalDue: 600000,
          balance: 0, paidAmount: 100000, paidAt: null, status: "PARTIALLY_PAID"
        },
        {
          installment: 1, scheduleVersion: 1, isCurrent: false,
          dueDate: new Date("2026-11-15T00:00:00.000Z"), principal: 450000,
          interest: 10000, totalDue: 460000, balance: 550000, paidAmount: 0,
          paidAt: null, status: "PENDING"
        }
      ],
      payments: [{ amount: 510000, paymentDate, status: "CONFIRMED" }]
    }
  });

  const result = await lookupPublicLoanPortal(prisma, {
    applicationNumber: "MC-2026-AB12CD34",
    accessToken: credential.token,
    now: () => new Date("2026-12-02T12:00:00.000Z")
  });

  assert.equal(result.status, "APPROVED");
  assert.ok(result.createdAt instanceof Date);
  assert.equal(result.loan.loanNumber, "LN-2026-ABCD1234");
  assert.equal(result.loan.balance, 500000);
  assert.equal(result.loan.paidAmount, 510000);
  assert.equal(result.loan.schedule.length, 2);
  assert.equal(result.loan.scheduleHistory.length, 1);
  assert.equal(result.loan.scheduleHistory[0].version, 1);
  assert.equal(result.loan.nextInstallment.installment, 2);
  assert.equal(result.loan.nextInstallment.outstanding, 500000);
  assert.equal(result.loan.payments.length, 1);
  assert.equal("id" in result.loan.schedule[0], false);
  assert.equal("id" in result.loan.scheduleHistory[0].installments[0], false);
  assert.equal("id" in result.loan.payments[0], false);
  assert.equal("notes" in result.loan.payments[0], false);
  assert.equal("applicant" in result, false);
  assert.equal(calls.updated, 1);
});

test("el portal público permite consultar una solicitud todavía sin préstamo", async () => {
  const { credential, prisma } = fixture();
  const result = await lookupPublicLoanPortal(prisma, {
    applicationNumber: "MC-2026-AB12CD34",
    accessToken: credential.token
  });
  assert.equal(result.applicationNumber, "MC-2026-AB12CD34");
  assert.equal(result.status, "APPROVED");
  assert.equal(result.loan, null);
});

test("el portal público rechaza tokens inválidos y credenciales revocadas", async () => {
  const { credential, prisma } = fixture();
  await assert.rejects(
    () => lookupPublicLoanPortal(prisma, {
      applicationNumber: "MC-2026-AB12CD34",
      accessToken: "token-incorrecto"
    }),
    (error) => error.status === 404
  );
  const revoked = fixture();
  const application = await revoked.prisma.loanApplication.findUnique();
  application.trackingCredential.revokedAt = new Date();
  await assert.rejects(
    () => lookupPublicLoanPortal(revoked.prisma, {
      applicationNumber: "MC-2026-AB12CD34",
      accessToken: revoked.credential.token
    }),
    (error) => error.status === 404
  );
});
