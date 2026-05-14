import type {
  OrmResponse,
  OrmMutationResponse,
  OrmQueryResponse,
  WithAutoFields,
} from '../types.js';

export function successResponse<T>(
  data: WithAutoFields<T>
): OrmMutationResponse<T> {
  return { data, error: null, success: true };
}

export function failureResponse<T>(
  operation: string,
  tableName: string,
  error: Error
): OrmMutationResponse<T> {
  console.error('[ORM Error]', operation, tableName, error.message);
  return { data: null, error: { message: error.message }, success: false };
}

export function querySuccessResponse<T>(
  data: WithAutoFields<T>[]
): OrmQueryResponse<T> {
  return { data, error: null };
}

export function queryErrorResponse<T>(
  operation: string,
  tableName: string,
  error: Error
): OrmQueryResponse<T> {
  console.error('[ORM Error]', operation, tableName, error.message);
  return { data: [], error: { message: error.message } };
}

export function singleSuccessResponse<T>(
  data: WithAutoFields<T> | null
): OrmResponse<T> {
  return { data, error: null };
}

export function singleErrorResponse<T>(
  operation: string,
  tableName: string,
  error: Error
): OrmResponse<T> {
  console.error('[ORM Error]', operation, tableName, error.message);
  return { data: null, error: { message: error.message } };
}
