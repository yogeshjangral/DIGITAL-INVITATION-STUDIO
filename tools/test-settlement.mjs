import { parseStatement } from '../src/app/core/reconciliation.ts';
import { calculateSettlements } from '../src/app/core/settlements.ts';

export function settlements(statement,batches,credits,today) {
  return calculateSettlements(parseStatement(statement),batches,credits,today);
}
