import { SqliteOrm } from '../orm.js';

interface User {
  name: string;
  email: string;
  age: number;
}

async function testColumnOperations() {
  const db = new SqliteOrm('test.db');

  console.log('\n=== Column Manager Tests ===\n');

  // Create a test record first
  console.log('1. Creating test user...');
  const createResult = await db.create('Users', {
    name: 'Column Test User',
    email: 'column@test.com',
    age: 25,
  });

  if (!createResult.success) {
    console.error('Failed to create test user:', createResult.error);
    db.close();
    return;
  }

  console.log('✓ Test user created:', createResult.data?.id);

  // Test column modification
  console.log('\n2. Renaming "age" column to "years"...');
  const renameResult = await db.column.rename('Users', 'age', 'years');

  if (renameResult.success) {
    console.log('✓ Column renamed successfully');
    console.log('  Old name: age → New name: years');
  } else {
    console.error('✗ Failed to rename column:', renameResult.error);
  }

  // Verify the modification worked
  console.log('\n3. Verifying data after column rename...');
  const findAfterModify = await db.find('Users', {
    filter: { email: { eq: 'column@test.com' } },
  });

  if (
    findAfterModify.data &&
    findAfterModify.data.length > 0 &&
    !findAfterModify.error
  ) {
    console.log('✓ Data retrieved with new column name:');
    console.log('  Name:', findAfterModify.data[0]?.name);
    console.log('  Years:', (findAfterModify.data[0] as any)?.years);
    console.log('  Total records found:', findAfterModify.data.length);
  } else {
    console.error('✗ Failed to retrieve data');
    if (findAfterModify.error) {
      console.error('  Error:', findAfterModify.error);
    }
    console.error('  Result:', JSON.stringify(findAfterModify, null, 2));
  }

  // Test column deletion
  console.log('\n4. Deleting "years" column...');
  const deleteResult = await db.column.delete('Users', 'years');

  if (deleteResult.success) {
    console.log('✓ Column deleted successfully');
  } else {
    console.error('✗ Failed to delete column:', deleteResult.error);
  }

  // Verify the deletion worked
  console.log('\n5. Verifying data after column deletion...');
  const findAfterDelete = await db.find('Users', {
    filter: { email: { eq: 'column@test.com' } },
  });

  if (
    findAfterDelete.data &&
    findAfterDelete.data.length > 0 &&
    !findAfterDelete.error
  ) {
    console.log('✓ Data retrieved without deleted column:');
    console.log('  Name:', findAfterDelete.data[0]?.name);
    console.log('  Email:', findAfterDelete.data[0]?.email);
    console.log('  Total records found:', findAfterDelete.data.length);
    console.log(
      '  Years field:',
      'years' in (findAfterDelete.data[0] || {})
        ? 'still exists ✗'
        : 'removed ✓'
    );
  } else {
    console.error('✗ Failed to retrieve data');
    if (findAfterDelete.error) {
      console.error('  Error:', findAfterDelete.error);
    }
    console.error('  Result:', JSON.stringify(findAfterDelete, null, 2));
  }

  // Clean up test user
  console.log('\n6. Cleaning up test user...');
  if (createResult.data?.id) {
    await db.delete('Users', createResult.data.id);
    console.log('✓ Test user deleted');
  }

  console.log('\n=== Column Manager Tests Complete ===\n');
  db.close();
}

testColumnOperations().catch((error) => {
  console.error('Unhandled error:', error);
  process.exit(1);
});
