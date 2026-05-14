import type { FindOptions } from '../types.js';
import type { WhereClause } from '../core/filter-builder.js';

export function buildSelectSql<T>(
  tableName: string,
  options: FindOptions<T>,
  whereClause: WhereClause
): { sql: string; params: any[] } {
  // Build SELECT clause
  let selectClause = '*';
  if (options.select && options.select.length > 0) {
    // Always include auto-fields
    const fields = [
      'id',
      'createdAt',
      'updatedAt',
      'deletedAt',
      ...options.select.map(String),
    ];
    selectClause = Array.from(new Set(fields)).join(', ');
  }

  let sql = `SELECT ${selectClause} FROM ${tableName}`;

  // Add WHERE clause
  if (whereClause.sql) {
    sql += ` WHERE ${whereClause.sql}`;
  }

  // Add ORDER BY
  if (options.orderBy) {
    const orderParts: string[] = [];
    for (const [key, direction] of Object.entries(options.orderBy)) {
      if (direction && typeof direction === 'string') {
        orderParts.push(`${String(key)} ${direction.toUpperCase()}`);
      }
    }
    if (orderParts.length > 0) {
      sql += ` ORDER BY ${orderParts.join(', ')}`;
    }
  }

  // Add LIMIT
  if (options.limit !== undefined) {
    sql += ` LIMIT ${options.limit}`;
  }

  // Add OFFSET
  if (options.offset !== undefined) {
    sql += ` OFFSET ${options.offset}`;
  }

  return { sql, params: whereClause.params };
}

export function buildInsertSql(
  tableName: string,
  data: Record<string, unknown>
): { sql: string; params: any[] } {
  const keys = Object.keys(data);
  const placeholders = keys.map(() => '?').join(', ');
  const values = keys.map((key) => data[key]);

  const sql = `INSERT INTO ${tableName} (${keys.join(', ')}) VALUES (${placeholders})`;

  return { sql, params: values };
}

export function buildUpdateSql(
  tableName: string,
  id: string,
  data: Record<string, unknown>
): { sql: string; params: any[] } {
  const keys = Object.keys(data);
  const setClause = keys.map((key) => `${key} = ?`).join(', ');
  const values = keys.map((key) => data[key]);

  const sql = `UPDATE ${tableName} SET ${setClause} WHERE id = ?`;

  return { sql, params: [...values, id] };
}

export function buildDeleteSql(
  tableName: string,
  id: string
): { sql: string; params: any[] } {
  const sql = `DELETE FROM ${tableName} WHERE id = ?`;
  return { sql, params: [id] };
}
