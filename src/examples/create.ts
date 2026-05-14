import { SqliteOrm } from '../orm.js';

interface Users {
  name: string;
  age: number;
  isActive: boolean;
  metadata: { theme: string; preferences: string[] };
}

interface Schema {
  users: Users;
  [key: string]: any;
}

async function main() {
  const db = new SqliteOrm<Schema>('./test.db');

  console.log('=== Creating Users ===\n');

  // Create first user
  console.log('Creating user: Erick...');
  const result1 = await db.create('users', {
    name: 'Erick',
    age: 31,
    isActive: true,
    metadata: { theme: 'dark', preferences: ['email', 'sms'] },
  });

  if (result1.success && result1.data) {
    console.log('✓ User created successfully!');
    console.log('  ID:', result1.data.id);
    console.log('  Name:', result1.data.name);
    console.log('  Age:', result1.data.age);
    console.log('  Is Active:', result1.data.isActive);
    console.log('  Metadata:', result1.data.metadata);
    console.log('  Created At:', result1.data.createdAt);
    console.log('  Updated At:', result1.data.updatedAt);
    console.log('  Deleted At:', result1.data.deletedAt);
  } else {
    console.log('✗ Failed to create user:', result1.error?.message);
  }

  console.log('\n---\n');

  // Create second user
  console.log('Creating user: Jane...');
  const result2 = await db.create('users', {
    name: 'Jane',
    age: 28,
    isActive: false,
    metadata: { theme: 'light', preferences: ['email'] },
  });

  if (result2.success && result2.data) {
    console.log('✓ User created successfully!');
    console.log('  ID:', result2.data.id);
    console.log('  Name:', result2.data.name);
    console.log('  Age:', result2.data.age);
  } else {
    console.log('✗ Failed to create user:', result2.error?.message);
  }

  console.log('\n---\n');

  // Create third user
  console.log('Creating user: Bob...');
  const result3 = await db.create('users', {
    name: 'Bob',
    age: 35,
    isActive: true,
    metadata: { theme: 'dark', preferences: ['push'] },
  });

  if (result3.success && result3.data) {
    console.log('✓ User created successfully!');
    console.log('  ID:', result3.data.id);
    console.log('  Name:', result3.data.name);
  } else {
    console.log('✗ Failed to create user:', result3.error?.message);
  }

  console.log('\n=== Done! ===');

  db.close();
}

main().catch(console.error);
