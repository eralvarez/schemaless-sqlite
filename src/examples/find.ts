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

  console.log('=== Finding Users ===\n');

  // Find all users
  console.log('1. Finding all users...');
  const allUsers = await db.find('users', {});
  if (allUsers.error) {
    console.log('✗ Error:', allUsers.error.message);
  } else {
    console.log(`✓ Found ${allUsers.data.length} users:`);
    allUsers.data.forEach((user) => {
      console.log(
        `  - ${user.name}, age ${user.age}, active: ${user.isActive}`
      );
    });
  }

  console.log('\n---\n');

  // Find users with filter (age >= 30)
  console.log('2. Finding users with age >= 30...');
  const filteredUsers = await db.find('users', {
    filter: { age: { gte: 30 } },
    orderBy: { age: 'desc' },
  });
  if (filteredUsers.error) {
    console.log('✗ Error:', filteredUsers.error.message);
  } else {
    console.log(`✓ Found ${filteredUsers.data.length} users:`);
    filteredUsers.data.forEach((user) => {
      console.log(`  - ${user.name}, age ${user.age}`);
    });
  }

  console.log('\n---\n');

  // Find active users
  console.log('3. Finding active users...');
  const activeUsers = await db.find('users', {
    filter: { isActive: { eq: true } },
  });
  if (activeUsers.error) {
    console.log('✗ Error:', activeUsers.error.message);
  } else {
    console.log(`✓ Found ${activeUsers.data.length} active users:`);
    activeUsers.data.forEach((user) => {
      console.log(`  - ${user.name}`);
    });
  }

  console.log('\n---\n');

  // Find one user by name
  console.log('4. Finding one user named "Erick"...');
  const oneUser = await db.findOne('users', {
    filter: { name: 'Erick' },
  });
  if (oneUser.error) {
    console.log('✗ Error:', oneUser.error.message);
  } else if (oneUser.data) {
    console.log('✓ Found user:');
    console.log('  ID:', oneUser.data.id);
    console.log('  Name:', oneUser.data.name);
    console.log('  Age:', oneUser.data.age);
    console.log('  Metadata:', oneUser.data.metadata);
  } else {
    console.log('✓ No user found with that name');
  }

  console.log('\n---\n');

  // Find by ID
  if (allUsers.data.length > 0) {
    const userId = allUsers.data[0]!.id;
    console.log(`5. Finding user by ID: ${userId}...`);
    const userById = await db.findById('users', userId);
    if (userById.error) {
      console.log('✗ Error:', userById.error.message);
    } else if (userById.data) {
      console.log('✓ Found user:');
      console.log('  Name:', userById.data.name);
      console.log('  Age:', userById.data.age);
    } else {
      console.log('✓ No user found with that ID');
    }
  }

  console.log('\n---\n');

  // Select specific fields
  console.log('6. Selecting only name and age...');
  const selectedFields = await db.find('users', {
    select: ['name', 'age'],
    limit: 3,
  });
  if (selectedFields.error) {
    console.log('✗ Error:', selectedFields.error.message);
  } else {
    console.log(`✓ Found ${selectedFields.data.length} users:`);
    selectedFields.data.forEach((user) => {
      console.log(`  - ${user.name}, age ${user.age}`);
      console.log('    ID:', user.id); // Auto-fields are always included
      console.log('    Created:', user.createdAt);
    });
  }

  console.log('\n---\n');

  // Pagination
  console.log('7. Pagination (limit 2, offset 1)...');
  const paginatedUsers = await db.find('users', {
    limit: 2,
    offset: 1,
    orderBy: { name: 'asc' },
  });
  if (paginatedUsers.error) {
    console.log('✗ Error:', paginatedUsers.error.message);
  } else {
    console.log(`✓ Found ${paginatedUsers.data.length} users:`);
    paginatedUsers.data.forEach((user) => {
      console.log(`  - ${user.name}`);
    });
  }

  console.log('\n=== Done! ===');

  db.close();
}

main().catch(console.error);
