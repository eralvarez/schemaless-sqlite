// Auto-fields injected by ORM to all entities
export type WithAutoFields<T> = T & {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
};

// Core response types
export interface OrmResponse<T> {
  data: WithAutoFields<T> | null;
  error: { message: string } | null;
}

export interface OrmMutationResponse<T> extends OrmResponse<T> {
  success: boolean;
}

export interface OrmQueryResponse<T> {
  data: WithAutoFields<T>[];
  error: { message: string } | null;
}

// Query filter types
export type FilterOperator = 'eq' | 'ne' | 'gt' | 'gte' | 'lt' | 'lte';

export type FilterValue<T> = T | { [K in FilterOperator]?: T };

export type Filter<T> = {
  [K in keyof Partial<T>]: FilterValue<T[K]>;
};

// Query options
export interface FindOptions<T> {
  filter?: Filter<T>;
  orderBy?: { [K in keyof Partial<T>]?: 'asc' | 'desc' };
  limit?: number;
  offset?: number;
  select?: (keyof T)[];
  includeSoftDeleted?: boolean;
}

// Metadata config stored in __metadata__ table
export type MetadataConfig = Record<string, 'boolean' | 'date' | 'json'>;

// SQLite type mapping
export type SqliteType = 'TEXT' | 'INTEGER' | 'NUMERIC' | 'REAL';

// Schema definition - user provides map of table names to interfaces
export type Schema = Record<string, Record<string, any>>;

// Payloads for mutations (no auto-fields needed from user)
export type CreatePayload<T> = T;
export type UpdatePayload<T> = Partial<T>;
