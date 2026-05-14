import type { SqliteType } from '../types.js';

export function detectJavaScriptType(
  value: unknown
): 'string' | 'number' | 'boolean' | 'date' | 'json' | 'null' {
  if (value === null || value === undefined) {
    return 'null';
  }

  if (value instanceof Date) {
    return 'date';
  }

  const type = typeof value;

  if (type === 'string') {
    return 'string';
  }

  if (type === 'number') {
    return 'number';
  }

  if (type === 'boolean') {
    return 'boolean';
  }

  if (type === 'object' || Array.isArray(value)) {
    return 'json';
  }

  return 'string'; // Fallback to string
}

export function mapToSqliteType(jsType: string): SqliteType {
  switch (jsType) {
    case 'string':
      return 'TEXT';
    case 'number':
      return 'NUMERIC';
    case 'boolean':
      return 'INTEGER'; // Store as 0/1
    case 'date':
      return 'TEXT'; // Store as ISO string
    case 'json':
      return 'TEXT'; // Store as JSON string
    case 'null':
      return 'TEXT'; // Default to TEXT for null values
    default:
      return 'TEXT';
  }
}

export function requiresMetadata(jsType: string): boolean {
  return jsType === 'boolean' || jsType === 'date' || jsType === 'json';
}

export function getMetadataType(
  jsType: string
): 'boolean' | 'date' | 'json' | null {
  if (jsType === 'boolean') return 'boolean';
  if (jsType === 'date') return 'date';
  if (jsType === 'json') return 'json';
  return null;
}
