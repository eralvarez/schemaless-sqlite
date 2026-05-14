import type { DatabaseWrapper } from '../core/database.js';
import type { SqliteType, MetadataConfig } from '../types.js';
import { MetadataManager } from './metadata-manager.js';
import {
  detectJavaScriptType,
  mapToSqliteType,
  requiresMetadata,
  getMetadataType,
} from '../utils/type-detector.js';
import { TypeMismatchError } from '../utils/errors.js';

export class SchemaManager {
  constructor(
    private db: DatabaseWrapper,
    private metadataManager: MetadataManager
  ) {}

  async tableExists(tableName: string): Promise<boolean> {
    const result = await this.db.get<{ count: number }>(
      "SELECT COUNT(*) as count FROM sqlite_master WHERE type='table' AND name=?",
      [tableName]
    );
    return (result?.count ?? 0) > 0;
  }

  async createTable(
    tableName: string,
    data: Record<string, unknown>
  ): Promise<void> {
    const columns: string[] = [
      'id TEXT PRIMARY KEY',
      'createdAt TEXT NOT NULL',
      'updatedAt TEXT NOT NULL',
      'deletedAt TEXT',
    ];

    const metadataConfig: MetadataConfig = {
      createdAt: 'date',
      updatedAt: 'date',
      deletedAt: 'date',
    };

    // Add columns for user data
    for (const [key, value] of Object.entries(data)) {
      const jsType = detectJavaScriptType(value);
      const sqliteType = mapToSqliteType(jsType);
      columns.push(`${key} ${sqliteType}`);

      // Track special types in metadata
      if (requiresMetadata(jsType)) {
        const metaType = getMetadataType(jsType);
        if (metaType) {
          metadataConfig[key] = metaType;
        }
      }
    }

    const createTableSql = `CREATE TABLE IF NOT EXISTS ${tableName} (${columns.join(', ')})`;
    await this.db.run(createTableSql);

    // Save metadata config
    await this.metadataManager.updateConfig(tableName, metadataConfig);
  }

  async columnExists(tableName: string, columnName: string): Promise<boolean> {
    const columns = await this.getColumnTypes(tableName);
    return columnName in columns;
  }

  async addColumn(
    tableName: string,
    columnName: string,
    value: unknown
  ): Promise<void> {
    const jsType = detectJavaScriptType(value);
    const sqliteType = mapToSqliteType(jsType);

    await this.db.run(
      `ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${sqliteType}`
    );

    // Track special types in metadata
    if (requiresMetadata(jsType)) {
      const metaType = getMetadataType(jsType);
      if (metaType) {
        await this.metadataManager.mergeConfig(tableName, columnName, metaType);
      }
    }
  }

  async getColumnTypes(tableName: string): Promise<Record<string, SqliteType>> {
    const columns = await this.db.all<{ name: string; type: string }>(
      `PRAGMA table_info(${tableName})`
    );

    const columnTypes: Record<string, SqliteType> = {};
    for (const col of columns) {
      columnTypes[col.name] = col.type as SqliteType;
    }

    return columnTypes;
  }

  async validateColumnType(
    tableName: string,
    columnName: string,
    value: unknown
  ): Promise<void> {
    const columnTypes = await this.getColumnTypes(tableName);
    const existingType = columnTypes[columnName];

    if (!existingType) {
      return; // Column doesn't exist yet, no validation needed
    }

    const jsType = detectJavaScriptType(value);
    const expectedType = mapToSqliteType(jsType);

    // Allow null values for any type
    if (value === null || value === undefined) {
      return;
    }

    if (existingType !== expectedType) {
      throw new TypeMismatchError(
        tableName,
        columnName,
        existingType,
        expectedType
      );
    }
  }

  async ensureSchema(
    tableName: string,
    data: Record<string, unknown>
  ): Promise<void> {
    const exists = await this.tableExists(tableName);

    if (!exists) {
      await this.createTable(tableName, data);
      return;
    }

    // Table exists, check for missing columns
    for (const [columnName, value] of Object.entries(data)) {
      // Skip null/undefined values - they don't define new schema
      if (value === null || value === undefined) {
        continue;
      }

      const columnExists = await this.columnExists(tableName, columnName);

      if (!columnExists) {
        await this.addColumn(tableName, columnName, value);
      } else {
        // Validate type consistency
        await this.validateColumnType(tableName, columnName, value);
      }
    }
  }
}
