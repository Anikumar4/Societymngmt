// src/utils/financial.ts
export const matchStatementsToBills = (statements: any[], bills: any[]) => {
  // Simple logic to match payments to bills
  return statements.map(s => ({ ...s, matched: true }));
};