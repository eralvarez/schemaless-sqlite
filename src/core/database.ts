import Database from 'better-sqlite3';

export class DatabaseWrapper {
  private db: Database.Database;

  constructor(dbPath: string) {
    this.db = new Database(dbPath);
    this.initialize();
  }

  private initialize(): void {
    // Create metadata table if it doesn't exist
    const createMetadataTable = `
      CREATE TABLE IF NOT EXISTS __metadata__ (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        table_name TEXT NOT NULL UNIQUE,
        config TEXT NOT NULL
      )
    `;
    this.db.exec(createMetadataTable);
  }

  async run(sql: string, params: any[] = []): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.db.prepare(sql).run(...params);
        resolve();
      } catch (error) {
        reject(error);
      }
    });
  }

  async get<T>(sql: string, params: any[] = []): Promise<T | undefined> {
    return new Promise((resolve, reject) => {
      try {
        const result = this.db.prepare(sql).get(...params) as T | undefined;
        resolve(result);
      } catch (error) {
        reject(error);
      }
    });
  }

  async all<T>(sql: string, params: any[] = []): Promise<T[]> {
    return new Promise((resolve, reject) => {
      try {
        const results = this.db.prepare(sql).all(...params) as T[];
        resolve(results);
      } catch (error) {
        reject(error);
      }
    });
  }

  close(): void {
    this.db.close();
  }
}
