import type {
  Schema,
  FindOptions,
  OrmResponse,
  OrmMutationResponse,
  OrmQueryResponse,
  CreatePayload,
  UpdatePayload,
} from './types.js';
import { DatabaseWrapper } from './core/database.js';
import { MetadataManager } from './managers/metadata-manager.js';
import { SchemaManager } from './managers/schema-manager.js';
import { ColumnManager } from './managers/column-manager.js';
import { QueryExecutor } from './core/query-executor.js';
import { buildWhereClause } from './core/filter-builder.js';
import {
  buildSelectSql,
  buildInsertSql,
  buildUpdateSql,
  buildDeleteSql,
} from './utils/sql-builder.js';
import { generateUUID } from './utils/uuid.js';
import {
  successResponse,
  failureResponse,
  querySuccessResponse,
  queryErrorResponse,
  singleSuccessResponse,
  singleErrorResponse,
} from './utils/response-helpers.js';

export class SqliteOrm<TSchema extends Schema = Schema> {
  private db: DatabaseWrapper;
  private metadataManager: MetadataManager;
  private schemaManager: SchemaManager;
  private queryExecutor: QueryExecutor;
  public column: ColumnManager;

  constructor(dbPath: string) {
    this.db = new DatabaseWrapper(dbPath);
    this.metadataManager = new MetadataManager(this.db);
    this.schemaManager = new SchemaManager(this.db, this.metadataManager);
    this.queryExecutor = new QueryExecutor(this.db, this.metadataManager);
    this.column = new ColumnManager(this.db, this.metadataManager);
  }

  async create<TTable extends keyof TSchema>(
    tableName: TTable,
    data: CreatePayload<TSchema[TTable]>
  ): Promise<OrmMutationResponse<TSchema[TTable]>> {
    try {
      const tableNameStr = String(tableName);

      // Generate UUID and add auto-fields
      const id = generateUUID();
      const now = new Date();
      const fullData = {
        id,
        ...data,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      };

      // Ensure schema exists
      await this.schemaManager.ensureSchema(tableNameStr, data as any);

      // Get metadata config and convert data
      const metadataConfig =
        (await this.metadataManager.getConfig(tableNameStr)) || {};
      const convertedData = this.queryExecutor.convertDataToSqlite(
        fullData,
        metadataConfig
      );

      // Build and execute INSERT
      const { sql, params } = buildInsertSql(tableNameStr, convertedData);
      const result = await this.queryExecutor.executeInsert<TSchema[TTable]>(
        tableNameStr,
        sql,
        params,
        id
      );

      return successResponse(result);
    } catch (error) {
      return failureResponse('create', String(tableName), error as Error);
    }
  }

  async find<TTable extends keyof TSchema>(
    tableName: TTable,
    options: FindOptions<TSchema[TTable]> = {}
  ): Promise<OrmQueryResponse<TSchema[TTable]>> {
    try {
      const tableNameStr = String(tableName);

      // Check if table exists
      const exists = await this.schemaManager.tableExists(tableNameStr);
      if (!exists) {
        return querySuccessResponse([]);
      }

      // Get metadata config
      const metadataConfig =
        (await this.metadataManager.getConfig(tableNameStr)) || {};

      // Build WHERE clause
      const whereClause = buildWhereClause(
        options.filter,
        metadataConfig,
        options.includeSoftDeleted || false
      );

      // Build SELECT SQL
      const { sql, params } = buildSelectSql(
        tableNameStr,
        options,
        whereClause
      );

      // Execute query
      const results = await this.queryExecutor.executeSelect<TSchema[TTable]>(
        tableNameStr,
        sql,
        params
      );

      return querySuccessResponse(results);
    } catch (error) {
      return queryErrorResponse('find', String(tableName), error as Error);
    }
  }

  async findOne<TTable extends keyof TSchema>(
    tableName: TTable,
    options: FindOptions<TSchema[TTable]>
  ): Promise<OrmResponse<TSchema[TTable]>> {
    try {
      const result = await this.find(tableName, { ...options, limit: 1 });

      if (result.error) {
        return singleErrorResponse(
          'findOne',
          String(tableName),
          new Error(result.error.message)
        );
      }

      const data = result.data.length > 0 ? result.data[0]! : null;
      return singleSuccessResponse(data);
    } catch (error) {
      return singleErrorResponse('findOne', String(tableName), error as Error);
    }
  }

  async findById<TTable extends keyof TSchema>(
    tableName: TTable,
    id: string
  ): Promise<OrmResponse<TSchema[TTable]>> {
    try {
      const result = await this.findOne(tableName, {
        filter: { id: { eq: id } } as any,
      });

      return result;
    } catch (error) {
      return singleErrorResponse('findById', String(tableName), error as Error);
    }
  }

  async update<TTable extends keyof TSchema>(
    tableName: TTable,
    id: string,
    data: UpdatePayload<TSchema[TTable]>
  ): Promise<OrmMutationResponse<TSchema[TTable]>> {
    try {
      const tableNameStr = String(tableName);

      // Add updatedAt
      const updateData = {
        ...data,
        updatedAt: new Date(),
      };

      // Ensure schema for new fields
      await this.schemaManager.ensureSchema(tableNameStr, data as any);

      // Get metadata config and convert data
      const metadataConfig =
        (await this.metadataManager.getConfig(tableNameStr)) || {};
      const convertedData = this.queryExecutor.convertDataToSqlite(
        updateData,
        metadataConfig
      );

      // Build and execute UPDATE
      const { sql, params } = buildUpdateSql(tableNameStr, id, convertedData);
      const result = await this.queryExecutor.executeUpdate<TSchema[TTable]>(
        tableNameStr,
        sql,
        params,
        id
      );

      if (!result) {
        return {
          data: null,
          error: null,
          success: false,
        };
      }

      return successResponse(result);
    } catch (error) {
      return failureResponse('update', String(tableName), error as Error);
    }
  }

  async delete<TTable extends keyof TSchema>(
    tableName: TTable,
    id: string
  ): Promise<OrmMutationResponse<TSchema[TTable]>> {
    try {
      // Delete is a soft delete - just set deletedAt
      const result = await this.update(tableName, id, {
        deletedAt: new Date(),
      } as any);

      return result;
    } catch (error) {
      return failureResponse('delete', String(tableName), error as Error);
    }
  }

  async restore<TTable extends keyof TSchema>(
    tableName: TTable,
    id: string
  ): Promise<OrmMutationResponse<TSchema[TTable]>> {
    try {
      // Find record including soft deleted
      const existing = await this.findOne(tableName, {
        filter: { id: { eq: id } } as any,
        includeSoftDeleted: true,
      });

      if (!existing.data) {
        return {
          data: null,
          error: null,
          success: false,
        };
      }

      // Check if it's actually soft deleted
      if (existing.data.deletedAt === null) {
        return {
          data: null,
          error: { message: 'Record is not deleted' },
          success: false,
        };
      }

      // Restore by setting deletedAt to null
      const result = await this.update(tableName, id, {
        deletedAt: null,
      } as any);

      return result;
    } catch (error) {
      return failureResponse('restore', String(tableName), error as Error);
    }
  }

  async hardDelete<TTable extends keyof TSchema>(
    tableName: TTable,
    id: string
  ): Promise<OrmMutationResponse<TSchema[TTable]>> {
    try {
      const tableNameStr = String(tableName);

      // Find record first (including soft deleted)
      const existing = await this.findOne(tableName, {
        filter: { id: { eq: id } } as any,
        includeSoftDeleted: true,
      });

      if (!existing.data) {
        return {
          data: null,
          error: null,
          success: false,
        };
      }

      // Hard delete - actually remove from database
      await this.db.run(`DELETE FROM ${tableNameStr} WHERE id = ?`, [id]);

      return successResponse(existing.data);
    } catch (error) {
      return failureResponse('hardDelete', String(tableName), error as Error);
    }
  }

  close(): void {
    this.db.close();
  }
}
