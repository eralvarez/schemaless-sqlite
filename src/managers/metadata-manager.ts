import type { MetadataConfig } from '../types.js';
import type { DatabaseWrapper } from '../core/database.js';

export class MetadataManager {
  constructor(private db: DatabaseWrapper) {}

  async getConfig(tableName: string): Promise<MetadataConfig | null> {
    const row = await this.db.get<{ config: string }>(
      'SELECT config FROM __metadata__ WHERE table_name = ?',
      [tableName]
    );

    if (!row) {
      return null;
    }

    try {
      return JSON.parse(row.config) as MetadataConfig;
    } catch {
      return null;
    }
  }

  async updateConfig(tableName: string, config: MetadataConfig): Promise<void> {
    const configJson = JSON.stringify(config);
    const existing = await this.getConfig(tableName);

    if (existing) {
      await this.db.run(
        'UPDATE __metadata__ SET config = ? WHERE table_name = ?',
        [configJson, tableName]
      );
    } else {
      await this.db.run(
        'INSERT INTO __metadata__ (table_name, config) VALUES (?, ?)',
        [tableName, configJson]
      );
    }
  }

  async mergeConfig(
    tableName: string,
    fieldName: string,
    metadataType: string
  ): Promise<void> {
    const existingConfig = (await this.getConfig(tableName)) || {};
    existingConfig[fieldName] = metadataType as 'boolean' | 'date' | 'json';
    await this.updateConfig(tableName, existingConfig);
  }

  async getFieldType(
    tableName: string,
    fieldName: string
  ): Promise<string | null> {
    const config = await this.getConfig(tableName);
    return config?.[fieldName] || null;
  }
}
