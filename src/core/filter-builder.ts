import type { Filter, FilterOperator, MetadataConfig } from '../types.js';
import { toSqliteValue } from '../utils/type-converter.js';

export interface WhereClause {
  sql: string;
  params: any[];
}

export function buildWhereClause<T>(
  filter: Filter<T> | undefined,
  metadataConfig: MetadataConfig,
  includeSoftDeleted: boolean
): WhereClause {
  const conditions: string[] = [];
  const params: any[] = [];

  // Build conditions from filter
  if (filter) {
    for (const [key, value] of Object.entries(filter)) {
      if (value === undefined) continue;

      const metadataType = metadataConfig[key];

      if (
        typeof value === 'object' &&
        value !== null &&
        !Array.isArray(value) &&
        !(value instanceof Date)
      ) {
        // Handle operator syntax: {gte: 30}
        for (const [op, opValue] of Object.entries(value)) {
          const condition = buildOperatorCondition(
            key,
            op as FilterOperator,
            opValue,
            metadataType
          );
          conditions.push(condition.sql);
          params.push(condition.param);
        }
      } else {
        // Simple equality
        const convertedValue = toSqliteValue(value, metadataType);
        conditions.push(`${key} = ?`);
        params.push(convertedValue);
      }
    }
  }

  // Add soft delete filter
  if (!includeSoftDeleted) {
    conditions.push('deletedAt IS NULL');
  }

  const sql = conditions.length > 0 ? conditions.join(' AND ') : '';
  return { sql, params };
}

function buildOperatorCondition(
  column: string,
  operator: FilterOperator,
  value: unknown,
  metadataType?: string
): { sql: string; param: any } {
  const convertedValue = toSqliteValue(value, metadataType);

  switch (operator) {
    case 'eq':
      return { sql: `${column} = ?`, param: convertedValue };
    case 'ne':
      return { sql: `${column} != ?`, param: convertedValue };
    case 'gt':
      return { sql: `${column} > ?`, param: convertedValue };
    case 'gte':
      return { sql: `${column} >= ?`, param: convertedValue };
    case 'lt':
      return { sql: `${column} < ?`, param: convertedValue };
    case 'lte':
      return { sql: `${column} <= ?`, param: convertedValue };
    default:
      return { sql: `${column} = ?`, param: convertedValue };
  }
}
