import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Create default admin credentials
  const adminExists = await prisma.credentials.findFirst({
    where: { role: 'admin' }
  });

  if (!adminExists) {
    await prisma.credentials.create({
      data: {
        gmail: 'admin@mindpathways.com',
        password: 'admin123',
        role: 'admin',
        password_changed: false,
        original_password: 'admin123'
      }
    });
    console.log('✅ Created default admin credentials');
  }

  // Create sample personality questions
  const questionsExist = await prisma.personalityQuestions.findFirst();

  if (!questionsExist) {
    const sampleQuestions = [
      { text: 'I am the life of the party', category: 'extraversion', order: 1, reverse: false },
      { text: 'I sympathize with others\' feelings', category: 'agreeableness', order: 2, reverse: false },
      { text: 'I get chores done right away', category: 'conscientiousness', order: 3, reverse: false },
      { text: 'I have frequent mood swings', category: 'neuroticism', order: 4, reverse: false },
      { text: 'I have a vivid imagination', category: 'openness', order: 5, reverse: false },
      { text: 'I don\'t talk a lot', category: 'extraversion', order: 6, reverse: true },
      { text: 'I am not interested in other people\'s problems', category: 'agreeableness', order: 7, reverse: true },
      { text: 'I often forget to put things back in their proper place', category: 'conscientiousness', order: 8, reverse: true },
      { text: 'I am relaxed most of the time', category: 'neuroticism', order: 9, reverse: true },
      { text: 'I am not interested in abstract ideas', category: 'openness', order: 10, reverse: true },
    ];

    for (const q of sampleQuestions) {
      await prisma.personalityQuestions.create({
        data: {
          question_text: q.text,
          trait_category: q.category,
          question_order: q.order,
          is_reverse_scored: q.reverse
        }
      });
    }
    console.log('✅ Created sample personality questions');
  }

  // Create sample mentors
  const mentorsExist = await prisma.mentors.findFirst();

  if (!mentorsExist) {
    const sampleMentors = [
      {
        name: 'Dr. Mentor 1',
        employee_id: 'M001',
        department: 'Computer Science',
        gmail: 'mentor1@college.edu'
      },
      {
        name: 'Dr. Mentor 2',
        employee_id: 'M002',
        department: 'Electronics',
        gmail: 'mentor2@college.edu'
      },
      {
        name: 'Dr. Mentor 3',
        employee_id: 'M003',
        department: 'Mechanical',
        gmail: 'mentor3@college.edu'
      }
    ];

    for (const mentor of sampleMentors) {
      await prisma.mentors.create({
        data: mentor
      });
    }
    console.log('✅ Created sample mentors');
  }

  // Create sample counselors
  const counselorsExist = await prisma.counselors.findFirst();

  if (!counselorsExist) {
    const sampleCounselors = [
      {
        name: 'Dr. Counselor 1',
        employee_id: 'C001',
        department: 'Psychology',
        gmail: 'counselor1@college.edu'
      },
      {
        name: 'Dr. Counselor 2',
        employee_id: 'C002',
        department: 'Counseling',
        gmail: 'counselor2@college.edu'
      }
    ];

    for (const counselor of sampleCounselors) {
      await prisma.counselors.create({
        data: counselor
      });
    }
    console.log('✅ Created sample counselors');
  }

  // Add additional test credentials for all roles
  const testCredentials = [
    {
      gmail: 'admin@mindpathways.com',
      password: 'admin123',
      role: 'admin' as const
    },
    {
      gmail: 'counselor@mindpathways.com', 
      password: 'counselor123',
      role: 'counselor' as const
    },
    {
      gmail: 'mentor@mindpathways.com',
      password: 'mentor123', 
      role: 'mentor' as const
    },
    {
      gmail: 'student@mindpathways.com',
      password: 'student123',
      role: 'student' as const
    }
  ];

  for (const cred of testCredentials) {
    const exists = await prisma.credentials.findFirst({
      where: { gmail: cred.gmail, role: cred.role }
    });

    if (!exists) {
      await prisma.credentials.create({
        data: {
          gmail: cred.gmail,
          password: cred.password,
          role: cred.role,
          password_changed: false,
          original_password: cred.password
        }
      });
      console.log(`✅ Created ${cred.role} credentials: ${cred.gmail}`);
    }
  }

  console.log('🎉 Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
