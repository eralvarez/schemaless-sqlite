export class OrmError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OrmError';
  }
}

export class TypeMismatchError extends OrmError {
  constructor(
    table: string,
    column: string,
    expected: string,
    received: string
  ) {
    super(
      `Type mismatch in table '${table}', column '${column}': expected ${expected}, received ${received}`
    );
    this.name = 'TypeMismatchError';
  }
}

export class ValidationError extends OrmError {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}
