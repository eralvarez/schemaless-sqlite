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

  console.log('=== Updating Users ===\n');

  // First, find a user to update
  const users = await db.find('users', { limit: 1 });

  if (users.data.length === 0) {
    console.log('No users found. Please run "npm run example:create" first.');
    db.close();
    return;
  }

  const userId = users.data[0]!.id;
  const userName = users.data[0]!.name;

  console.log(`Found user: ${userName} (ID: ${userId})`);
  console.log('Original data:');
  console.log('  Age:', users.data[0]!.age);
  console.log('  Is Active:', users.data[0]!.isActive);
  console.log('  Updated At:', users.data[0]!.updatedAt);

  console.log('\n---\n');

  // Update user
  console.log('1. Updating user age and activity status...');
  const updateResult = await db.update('users', userId, {
    age: 32,
    isActive: false,
  });

  if (updateResult.success && updateResult.data) {
    console.log('✓ User updated successfully!');
    console.log('  Name:', updateResult.data.name);
    console.log('  Age:', updateResult.data.age);
    console.log('  Is Active:', updateResult.data.isActive);
    console.log('  Updated At:', updateResult.data.updatedAt);
  } else if (!updateResult.success && !updateResult.error) {
    console.log('✗ User not found');
  } else {
    console.log('✗ Failed to update user:', updateResult.error?.message);
  }

  console.log('\n---\n');

  // Add new field dynamically
  console.log('2. Adding new field "email" dynamically...');
  const updateWithNewField = await db.update('users', userId, {
    email: 'erick@example.com',
  } as any);

  if (updateWithNewField.success && updateWithNewField.data) {
    console.log('✓ New field added successfully!');
    console.log('  Name:', updateWithNewField.data.name);
    console.log('  Email:', (updateWithNewField.data as any).email);
  } else {
    console.log('✗ Failed to add field:', updateWithNewField.error?.message);
  }

  console.log('\n---\n');

  // Soft delete user
  console.log('3. Soft deleting user...');
  const softDeleteResult = await db.delete('users', userId);

  if (softDeleteResult.success && softDeleteResult.data) {
    console.log('✓ User soft deleted successfully!');
    console.log('  Name:', softDeleteResult.data.name);
    console.log('  Deleted At:', softDeleteResult.data.deletedAt);
  } else {
    console.log('✗ Failed to soft delete:', softDeleteResult.error?.message);
  }

  console.log('\n---\n');

  // Verify soft delete (should not find the user)
  console.log('4. Verifying soft delete (should not find user)...');
  const afterDelete = await db.find('users', {
    filter: { name: userName },
  });

  console.log(
    `✓ Found ${afterDelete.data.length} users (should be 0 if soft deleted)`
  );

  console.log('\n---\n');

  // Find with soft deleted included
  console.log('5. Finding user with soft deleted included...');
  const withDeleted = await db.findOne('users', {
    filter: { name: userName },
    includeSoftDeleted: true,
  });

  if (withDeleted.data) {
    console.log('✓ Found soft deleted user:');
    console.log('  Name:', withDeleted.data.name);
    console.log('  Deleted At:', withDeleted.data.deletedAt);
  }

  console.log('\n---\n');

  // Restore user
  console.log('6. Restoring soft deleted user...');
  const restoreResult = await db.restore('users', userId);

  if (restoreResult.success && restoreResult.data) {
    console.log('✓ User restored successfully!');
    console.log('  Name:', restoreResult.data.name);
    console.log('  Deleted At:', restoreResult.data.deletedAt);
    console.log('  Updated At:', restoreResult.data.updatedAt);
  } else {
    console.log('✗ Failed to restore user:', restoreResult.error?.message);
  }

  console.log('\n---\n');

  // Verify restore
  console.log('7. Verifying restore (should find user now)...');
  const afterRestore = await db.find('users', {
    filter: { name: userName },
  });

  console.log(
    `✓ Found ${afterRestore.data.length} users (should be 1 if restored)`
  );
  if (afterRestore.data.length > 0) {
    console.log('  Name:', afterRestore.data[0]!.name);
  }

  console.log('\n=== Done! ===');

  db.close();
}

main().catch(console.error);
