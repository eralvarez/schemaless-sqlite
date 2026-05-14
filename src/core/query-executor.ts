import type { DatabaseWrapper } from './database.js';
import type { MetadataConfig, WithAutoFields } from '../types.js';
import { MetadataManager } from '../managers/metadata-manager.js';
import { fromSqliteValue, toSqliteValue } from '../utils/type-converter.js';

export class QueryExecutor {
  constructor(
    private db: DatabaseWrapper,
    private metadataManager: MetadataManager
  ) {}

  async executeSelect<T>(
    tableName: string,
    sql: string,
    params: any[]
  ): Promise<WithAutoFields<T>[]> {
    const rows = await this.db.all<Record<string, unknown>>(sql, params);
    const metadataConfig =
      (await this.metadataManager.getConfig(tableName)) || {};

    return rows.map((row) => this.convertRowFromSqlite<T>(row, metadataConfig));
  }

  async executeInsert<T>(
    tableName: string,
    sql: string,
    params: any[],
    id: string
  ): Promise<WithAutoFields<T>> {
    await this.db.run(sql, params);

    // Fetch the created record
    const row = await this.db.get<Record<string, unknown>>(
      `SELECT * FROM ${tableName} WHERE id = ?`,
      [id]
    );

    if (!row) {
      throw new Error('Failed to fetch created record');
    }

    const metadataConfig =
      (await this.metadataManager.getConfig(tableName)) || {};
    return this.convertRowFromSqlite<T>(row, metadataConfig);
  }

  async executeUpdate<T>(
    tableName: string,
    sql: string,
    params: any[],
    id: string
  ): Promise<WithAutoFields<T> | null> {
    await this.db.run(sql, params);

    // Fetch the updated record
    const row = await this.db.get<Record<string, unknown>>(
      `SELECT * FROM ${tableName} WHERE id = ?`,
      [id]
    );

    if (!row) {
      return null;
    }

    const metadataConfig =
      (await this.metadataManager.getConfig(tableName)) || {};
    return this.convertRowFromSqlite<T>(row, metadataConfig);
  }

  async executeDelete(sql: string, params: any[]): Promise<void> {
    await this.db.run(sql, params);
  }

  private convertRowFromSqlite<T>(
    row: Record<string, unknown>,
    metadataConfig: MetadataConfig
  ): WithAutoFields<T> {
    const converted: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(row)) {
      const metadataType = metadataConfig[key];
      converted[key] = fromSqliteValue(value, metadataType);
    }

    return converted as WithAutoFields<T>;
  }

  convertDataToSqlite(
    data: Record<string, unknown>,
    metadataConfig: MetadataConfig
  ): Record<string, unknown> {
    const converted: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(data)) {
      const metadataType = metadataConfig[key];
      converted[key] = toSqliteValue(value, metadataType);
    }

    return converted;
  }
}
