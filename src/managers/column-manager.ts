import type { DatabaseWrapper } from '../core/database.js';
import type { OrmMutationResponse } from '../types.js';
import { MetadataManager } from './metadata-manager.js';
import { failureResponse, successResponse } from '../utils/response-helpers.js';
import { mapToSqliteType } from '../utils/type-detector.js';

export class ColumnManager {
  constructor(
    private db: DatabaseWrapper,
    private metadataManager: MetadataManager
  ) {}

  async rename(
    tableName: string,
    oldColumnName: string,
    newColumnName: string
  ): Promise<OrmMutationResponse<void>> {
    try {
      // Get current table schema
      const columns = await this.db.all<{ name: string; type: string }>(
        `PRAGMA table_info(${tableName})`
      );

      const targetColumn = columns.find((col) => col.name === oldColumnName);
      if (!targetColumn) {
        throw new Error(`Column '${oldColumnName}' does not exist`);
      }

      // Create new table with renamed column
      const newColumns = columns.map((col) => {
        if (col.name === oldColumnName) {
          return `${newColumnName} ${col.type}`;
        }
        return `${col.name} ${col.type}`;
      });

      const tempTableName = `${tableName}_temp`;
      const createTempTable = `CREATE TABLE ${tempTableName} (${newColumns.join(', ')})`;
      await this.db.run(createTempTable);

      // Copy data with column renaming
      const oldColumnNames = columns.map((col) => col.name).join(', ');
      const newColumnNames = columns
        .map((col) => (col.name === oldColumnName ? newColumnName : col.name))
        .join(', ');

      await this.db.run(
        `INSERT INTO ${tempTableName} (${newColumnNames}) SELECT ${oldColumnNames} FROM ${tableName}`
      );

      // Drop old table
      await this.db.run(`DROP TABLE ${tableName}`);

      // Rename temp table
      await this.db.run(`ALTER TABLE ${tempTableName} RENAME TO ${tableName}`);

      // Update metadata if needed
      const config = await this.metadataManager.getConfig(tableName);
      if (config && config[oldColumnName]) {
        const metaType = config[oldColumnName];
        delete config[oldColumnName];
        config[newColumnName] = metaType;
        await this.metadataManager.updateConfig(tableName, config);
      }

      return successResponse(undefined as any);
    } catch (error) {
      return failureResponse('column.rename', tableName, error as Error);
    }
  }

  async modify(
    tableName: string,
    columnName: string,
    newType: string
  ): Promise<OrmMutationResponse<void>> {
    try {
      // SQLite doesn't support ALTER COLUMN, so we need to recreate the table
      const sqliteType = mapToSqliteType(newType);

      // Get current table schema
      const columns = await this.db.all<{ name: string; type: string }>(
        `PRAGMA table_info(${tableName})`
      );

      if (!columns.find((col) => col.name === columnName)) {
        throw new Error(`Column '${columnName}' does not exist`);
      }

      // Create new table with updated schema
      const newColumns = columns.map((col) => {
        if (col.name === columnName) {
          return `${col.name} ${sqliteType}`;
        }
        return `${col.name} ${col.type}`;
      });

      const tempTableName = `${tableName}_temp`;
      const createTempTable = `CREATE TABLE ${tempTableName} (${newColumns.join(', ')})`;
      await this.db.run(createTempTable);

      // Copy data
      const columnNames = columns.map((col) => col.name).join(', ');
      await this.db.run(
        `INSERT INTO ${tempTableName} (${columnNames}) SELECT ${columnNames} FROM ${tableName}`
      );

      // Drop old table
      await this.db.run(`DROP TABLE ${tableName}`);

      // Rename temp table
      await this.db.run(`ALTER TABLE ${tempTableName} RENAME TO ${tableName}`);

      // Update metadata if needed
      // (For simplicity, we'll preserve existing metadata)

      return successResponse(undefined as any);
    } catch (error) {
      return failureResponse('column.modify', tableName, error as Error);
    }
  }

  async delete(
    tableName: string,
    columnName: string
  ): Promise<OrmMutationResponse<void>> {
    try {
      // SQLite doesn't support DROP COLUMN, so we need to recreate the table

      // Get current table schema
      const columns = await this.db.all<{ name: string; type: string }>(
        `PRAGMA table_info(${tableName})`
      );

      if (!columns.find((col) => col.name === columnName)) {
        throw new Error(`Column '${columnName}' does not exist`);
      }

      // Filter out the column to delete
      const remainingColumns = columns.filter((col) => col.name !== columnName);

      if (remainingColumns.length === 0) {
        throw new Error('Cannot delete all columns from table');
      }

      // Create new table without the column
      const newColumns = remainingColumns.map(
        (col) => `${col.name} ${col.type}`
      );

      const tempTableName = `${tableName}_temp`;
      const createTempTable = `CREATE TABLE ${tempTableName} (${newColumns.join(', ')})`;
      await this.db.run(createTempTable);

      // Copy data (excluding the deleted column)
      const columnNames = remainingColumns.map((col) => col.name).join(', ');
      await this.db.run(
        `INSERT INTO ${tempTableName} (${columnNames}) SELECT ${columnNames} FROM ${tableName}`
      );

      // Drop old table
      await this.db.run(`DROP TABLE ${tableName}`);

      // Rename temp table
      await this.db.run(`ALTER TABLE ${tempTableName} RENAME TO ${tableName}`);

      // Update metadata config (remove the field)
      const config = await this.metadataManager.getConfig(tableName);
      if (config && config[columnName]) {
        delete config[columnName];
        await this.metadataManager.updateConfig(tableName, config);
      }

      return successResponse(undefined as any);
    } catch (error) {
      return failureResponse('column.delete', tableName, error as Error);
    }
  }
}
