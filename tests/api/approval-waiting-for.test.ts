// @featuretrace:people — OPS-17: Approvals shows requests the viewer can't decide read-only, "Waiting for <role>".
// Layer: test
// Data flow: fixtures → approvalWaitingFor (pure) → null (may decide) or who decides (centre-scoped)
// Related: lib/approvals.ts, lib/staff.ts, app/dashboard/supervisor/governance/approvals/page.tsx
import { approvalWaitingFor } from "@/lib/approvals";

const supervisor = { id: "sup", role: "CENTER_SUPERVISOR", canApproveRefunds: false };
const finance = { id: "fin", role: "FINANCE_ADMIN", canApproveRefunds: true };
const centreAdmin = { id: "ca", role: "CENTER_ADMIN", canApproveRefunds: true };
const superAdmin = { id: "sa", role: "SUPER_ADMIN", canApproveRefunds: true };

const toSupervisor = { type: "ROLE_CHANGE", requestedById: "x", metadata: { from: "TEACHER", to: "CENTER_SUPERVISOR", name: "Sam" } };
const toCentreAdmin = { type: "ROLE_CHANGE", requestedById: "x", metadata: { from: "CENTER_SUPERVISOR", to: "CENTER_ADMIN", name: "Sam" } };
const refund = { type: "REFUND", requestedById: "x", metadata: null };
const waiver = { type: "FEE_WAIVER", requestedById: "x", metadata: null };

describe("approvalWaitingFor", () => {
  it("negative: a supervisor can't decide role changes or refunds; a finance admin can't decide role changes", () => {
    expect(approvalWaitingFor(supervisor, toSupervisor)).toBe("a centre admin");
    expect(approvalWaitingFor(supervisor, toCentreAdmin)).toBe("a super admin");
    expect(approvalWaitingFor(supervisor, refund)).toBe("a finance admin or centre admin");
    expect(approvalWaitingFor(finance, toSupervisor)).toBe("a centre admin");
    expect(approvalWaitingFor(centreAdmin, toCentreAdmin)).toBe("a super admin");
  });

  it("positive: whoever the routes let decide gets null", () => {
    expect(approvalWaitingFor(finance, refund)).toBeNull();
    expect(approvalWaitingFor(centreAdmin, refund)).toBeNull();
    expect(approvalWaitingFor(centreAdmin, toSupervisor)).toBeNull();
    expect(approvalWaitingFor(superAdmin, toCentreAdmin)).toBeNull();
    expect(approvalWaitingFor(supervisor, waiver)).toBeNull();
  });

  it("edge: your own request is not 'waiting for' anyone else here (the page says you raised it); bad role metadata waits for a centre admin", () => {
    expect(approvalWaitingFor(supervisor, { ...toSupervisor, requestedById: "sup" })).toBeNull();
    expect(approvalWaitingFor(supervisor, { type: "ROLE_CHANGE", requestedById: "x", metadata: { to: "PIRATE" } })).toBe("a centre admin");
  });
});
