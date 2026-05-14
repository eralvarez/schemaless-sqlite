export function toSqliteValue(
  value: unknown,
  metadataType?: string
): string | number | null {
  if (value === null || value === undefined) {
    return null;
  }

  if (metadataType === 'boolean') {
    return booleanToInt(value as boolean);
  }

  if (metadataType === 'date') {
    return dateToIso(value as Date);
  }

  if (metadataType === 'json') {
    return objectToJson(value as object | any[]);
  }

  // Default: return as-is for string and number
  return value as string | number;
}

export function fromSqliteValue(
  value: unknown,
  metadataType?: string
): unknown {
  if (value === null || value === undefined) {
    return null;
  }

  if (metadataType === 'boolean') {
    return intToBoolean(value as number);
  }

  if (metadataType === 'date') {
    return isoToDate(value as string);
  }

  if (metadataType === 'json') {
    return jsonToObject(value as string);
  }

  return value;
}

export function booleanToInt(value: boolean): number {
  return value ? 1 : 0;
}

export function intToBoolean(value: number): boolean {
  return value === 1;
}

export function dateToIso(value: Date): string {
  return value.toISOString();
}

export function isoToDate(value: string): Date {
  return new Date(value);
}

export function objectToJson(value: object | any[]): string {
  return JSON.stringify(value);
}

export function jsonToObject(value: string): object | any[] {
  return JSON.parse(value);
}
