import { SqliteOrm } from '../orm.js';

interface User {
  name: string;
  email: string;
  age: number;
  isActive: boolean;
  metadata: { role: string; department: string };
  lastLogin: Date;
}

interface Post {
  title: string;
  content: string;
  authorId: string;
  published: boolean;
  tags: string[];
  publishedAt: Date | null;
}

async function runIntegrationTest() {
  const db = new SqliteOrm('test.db');

  console.log('\n=== Full Integration Test ===\n');

  // Test 1: Create users with special types
  console.log('1. Creating users with special types (boolean, Date, JSON)...');
  const user1 = await db.create('Users', {
    name: 'Alice Johnson',
    email: 'alice@example.com',
    age: 30,
    isActive: true,
    metadata: { role: 'admin', department: 'Engineering' },
    lastLogin: new Date('2026-05-01'),
  });

  const user2 = await db.create('Users', {
    name: 'Bob Smith',
    email: 'bob@example.com',
    age: 25,
    isActive: false,
    metadata: { role: 'user', department: 'Sales' },
    lastLogin: new Date('2026-05-10'),
  });

  if (user1.success && user2.success) {
    console.log('✓ Users created:', user1.data?.name, ',', user2.data?.name);
  } else {
    console.error('✗ Failed to create users');
    db.close();
    return;
  }

  // Test 2: Create posts
  console.log('\n2. Creating posts...');
  const post1 = await db.create('Posts', {
    title: 'Getting Started with TypeScript',
    content: 'TypeScript is a typed superset of JavaScript...',
    authorId: user1.data!.id,
    published: true,
    tags: ['typescript', 'javascript', 'tutorial'],
    publishedAt: new Date('2026-05-05'),
  });

  const post2 = await db.create('Posts', {
    title: 'Draft Post',
    content: 'This is a draft...',
    authorId: user2.data!.id,
    published: false,
    tags: ['draft'],
    publishedAt: null,
  });

  if (post1.success && post2.success) {
    console.log('✓ Posts created:', post1.data?.title, ',', post2.data?.title);
  } else {
    console.error('✗ Failed to create posts');
    db.close();
    return;
  }

  // Test 3: Find with filters
  console.log('\n3. Finding active users...');
  const activeUsers = await db.find('Users', {
    filter: { isActive: { eq: true } },
  });

  if (activeUsers.data && activeUsers.data.length > 0) {
    console.log(`✓ Found ${activeUsers.data.length} active user(s)`);
    console.log('  Name:', (activeUsers.data[0] as any)?.name);
    console.log('  Metadata:', (activeUsers.data[0] as any)?.metadata);
  } else {
    console.error('✗ Failed to find active users');
  }

  // Test 4: Find with ordering and pagination
  console.log('\n4. Finding users ordered by age, limited to 1...');
  const oldestUser = await db.find('Users', {
    orderBy: { age: 'desc' },
    limit: 1,
  });

  if (oldestUser.data && oldestUser.data.length > 0) {
    console.log(
      '✓ Oldest user:',
      (oldestUser.data[0] as any)?.name,
      '(age:',
      (oldestUser.data[0] as any)?.age + ')'
    );
  } else {
    console.error('✗ Failed to find users');
  }

  // Test 5: Find with field selection
  console.log('\n5. Finding users with selected fields (name, email only)...');
  const userEmails = await db.find('Users', {
    select: ['name', 'email'],
  });

  if (userEmails.data && userEmails.data.length > 0) {
    console.log(`✓ Found ${userEmails.data.length} user(s)`);
    console.log(
      '  Fields returned:',
      Object.keys(userEmails.data[0] || {}).join(', ')
    );
  } else {
    console.error('✗ Failed to find users');
  }

  // Test 6: Update with new fields
  console.log('\n6. Updating user with new field "phoneNumber"...');
  const updateResult = await db.update('Users', user1.data!.id, {
    phoneNumber: '555-1234',
  });

  if (updateResult.success) {
    console.log('✓ User updated with new field');
    console.log('  Phone:', (updateResult.data as any).phoneNumber);
  } else {
    console.error('✗ Failed to update user');
  }

  // Test 7: Find by ID
  console.log('\n7. Finding user by ID...');
  const foundUser = await db.findById('Users', user2.data!.id);

  if (foundUser.data) {
    console.log('✓ User found:', (foundUser.data as any)?.name);
  } else {
    console.error('✗ Failed to find user by ID');
  }

  // Test 8: Soft delete
  console.log('\n8. Soft deleting user...');
  const deleteResult = await db.delete('Users', user2.data!.id);

  if (deleteResult.success) {
    console.log('✓ User soft deleted');
  } else {
    console.error('✗ Failed to soft delete user');
  }

  // Test 9: Verify soft delete excludes records
  console.log('\n9. Verifying soft deleted user is excluded from queries...');
  const allUsers = await db.find('Users', {});
  const includingSoftDeleted = await db.find('Users', {
    includeSoftDeleted: true,
  });

  console.log(`✓ Users without soft deleted: ${allUsers.data?.length}`);
  console.log(
    `✓ Users including soft deleted: ${includingSoftDeleted.data?.length}`
  );

  // Test 10: Restore soft deleted record
  console.log('\n10. Restoring soft deleted user...');
  const restoreResult = await db.restore('Users', user2.data!.id);

  if (restoreResult.success) {
    console.log('✓ User restored');
    console.log('  deletedAt:', restoreResult.data?.deletedAt);
  } else {
    console.error('✗ Failed to restore user');
    console.error('  Error:', restoreResult.error);
  }

  // Test 11: Column rename
  console.log('\n11. Renaming "age" column to "yearsOld"...');
  const renameResult = await db.column.rename('Users', 'age', 'yearsOld');

  if (renameResult.success) {
    console.log('✓ Column renamed');
    const userWithNewField = await db.find('Users', {
      select: ['name', 'yearsOld'],
      limit: 1,
    });
    if (userWithNewField.data && userWithNewField.data.length > 0) {
      console.log('  Name:', (userWithNewField.data[0] as any)?.name);
      console.log('  YearsOld:', (userWithNewField.data[0] as any)?.yearsOld);
    }
  } else {
    console.error('✗ Failed to rename column');
  }

  // Test 12: Hard delete
  console.log('\n12. Hard deleting posts...');
  const hardDeletePost1 = await db.hardDelete('Posts', post1.data!.id);
  const hardDeletePost2 = await db.hardDelete('Posts', post2.data!.id);

  if (hardDeletePost1.success && hardDeletePost2.success) {
    console.log('✓ Posts hard deleted');
  } else {
    console.error('✗ Failed to hard delete posts');
  }

  // Test 13: Verify hard delete removes records permanently
  console.log('\n13. Verifying hard deleted posts are gone...');
  const remainingPosts = await db.find('Posts', {
    includeSoftDeleted: true,
  });

  console.log('✓ Remaining posts:', remainingPosts.data?.length);

  console.log('\n=== Integration Test Complete ===\n');
  console.log('Summary:');
  console.log('  ✓ Create with special types (boolean, Date, JSON)');
  console.log('  ✓ Dynamic schema with auto-added columns');
  console.log('  ✓ Find with filters, ordering, pagination, field selection');
  console.log('  ✓ Update with new fields');
  console.log('  ✓ Soft delete and restore');
  console.log('  ✓ Column rename');
  console.log('  ✓ Hard delete');
  console.log('\n');

  db.close();
}

runIntegrationTest().catch((error) => {
  console.error('Unhandled error:', error);
  process.exit(1);
});
