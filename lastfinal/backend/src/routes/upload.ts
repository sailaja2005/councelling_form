import express from 'express';
import multer from 'multer';
import * as XLSX from 'xlsx';
import { z } from 'zod';
import { prisma } from '../index.js';

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
        file.mimetype === 'application/vnd.ms-excel' ||
        file.mimetype === 'text/csv') {
      cb(null, true);
    } else {
      cb(new Error('Only Excel and CSV files are allowed'));
    }
  }
});

// Validation schema for credentials
const credentialSchema = z.object({
  gmail: z.string().email(),
  password: z.string().min(1),
  role: z.enum(['admin', 'counselor', 'mentor', 'student'])
});

// Upload credentials
router.post('/credentials', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    console.log('📤 Processing credentials file:', req.file.originalname);

    // Parse Excel file
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);

    console.log('📋 Parsed credentials data:', data.length, 'records');

    // Validate and process credentials
    const credentials = [];
    for (const row of data) {
      try {
        const credential = credentialSchema.parse({
          gmail: row.gmail || row.email || row.Email || row.Gmail,
          password: row.password || row.Password,
          role: row.role || row.Role
        });

        credentials.push({
          ...credential,
          original_password: credential.password,
          password_changed: false,
          created_at: new Date(),
          updated_at: new Date()
        });
      } catch (error) {
        console.warn('⚠️ Skipping invalid credential row:', row, error);
      }
    }

    console.log('✅ Valid credentials to insert:', credentials.length);
    if (credentials.length === 0) {
      return res.status(400).json({ success: false, error: 'No valid credentials rows found' });
    }

    // Insert credentials into database
    const insertedCredentials = await prisma.$transaction(async (tx) => {
      const results: any[] = [];
      for (const credential of credentials) {
        try {
          const result = await tx.credentials.create({ data: credential });
          results.push(result);
        } catch (err) {
          console.warn('⚠️ Failed to insert credential:', credential.gmail, err);
        }
      }
      return results;
    });

    // Log upload
    await prisma.uploadLogs.create({
      data: {
        file_name: req.file.originalname,
        file_type: req.file.mimetype,
        records_count: insertedCredentials.length,
        status: 'success'
      }
    });

    console.log('✅ All credentials processed successfully');

    res.json({
      success: true,
      message: `Successfully processed ${insertedCredentials.length} credentials`,
      count: insertedCredentials.length
    });

  } catch (error) {
    console.error('❌ Error processing credentials file:', error);

    // Log error
    await prisma.uploadLogs.create({
      data: {
        file_name: req.file?.originalname || 'unknown',
        file_type: req.file?.mimetype || 'unknown',
        records_count: 0,
        status: 'error',
        error_message: error instanceof Error ? error.message : 'Unknown error'
      }
    });

    res.status(500).json({
      success: false,
      error: 'Failed to process credentials file',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Upload students data
router.post('/students', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    console.log('📤 Processing students file:', req.file.originalname);

    // Parse Excel file
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(worksheet);

    console.log('📋 Parsed students data:', rows.length, 'records');

    // Process students data
    const students: any[] = [];
    for (const row of rows) {
      try {
        const student = {
          name: row.name || row.Name || '',
          roll_number: row.roll_number || row.rollNumber || row.RollNumber || row['Roll Number'] || '',
          age: row.age || row.Age ? parseInt(row.age || row.Age) : null,
          gender: row.gender || row.Gender || null,
          address: row.address || row.Address || null,
          education: row.education || row.Education || null,
          student_mobile: row.student_mobile || row.mobile || row.Mobile || null,
          student_email: row.student_email || row.email || row.Email || null,
          academic_year: String(row.academic_year || row.AcademicYear || row.year_of_s || row['year_of_s'] || row.YearOfS || ''),
          mentor_name: row.mentor_name || row.mentorName || row.MentorName || row['mentor_name'] || null,
          created_at: new Date(),
          updated_at: new Date()
        };

        if (student.name && student.roll_number && student.mentor_name && student.academic_year) {
          students.push(student);
        }
      } catch (error) {
        console.warn('⚠️ Skipping invalid student row:', row, error);
      }
    }

    console.log('✅ Valid students to insert:', students.length);
    if (students.length === 0) {
      return res.status(400).json({ success: false, error: 'No valid student rows found. Required columns: roll_number, mentor_name, year_of_s, name' });
    }

    // Check mentors exist
    const mentorNamesInFile = [...new Set(students.map(s => s.mentor_name).filter(Boolean))] as string[];
    const mentors = await prisma.mentors.findMany({ where: { name: { in: mentorNamesInFile } }, select: { name: true } });
    const mentorSet = new Set(mentors.map(m => m.name));
    const missingMentors = mentorNamesInFile.filter(n => !mentorSet.has(n));
    if (missingMentors.length > 0) {
      return res.status(400).json({ success: false, error: 'Missing mentors', missingMentors });
    }

    // Detect existing students by roll_number
    const rollNumbers = students.map(s => s.roll_number);
    const existingStudentsDb = await prisma.students.findMany({ where: { roll_number: { in: rollNumbers } }, select: { roll_number: true } });
    const existingRolls = new Set(existingStudentsDb.map(s => s.roll_number));
    const duplicates = students.filter(s => existingRolls.has(s.roll_number)).map(s => s.roll_number);
    if (duplicates.length > 0) {
      return res.status(400).json({ success: false, error: 'Duplicate students', duplicates });
    }

    // Insert students into database in bulk
    await prisma.students.createMany({ data: students, skipDuplicates: true });
    const insertedStudents = students;

    // Log upload
    await prisma.uploadLogs.create({
      data: {
        file_name: req.file.originalname,
        file_type: req.file.mimetype,
        records_count: insertedStudents.length,
        status: 'success'
      }
    });

    console.log('✅ All students processed successfully');

    res.json({ success: true, message: `Successfully processed ${insertedStudents.length} students`, count: insertedStudents.length });

  } catch (error) {
    console.error('❌ Error processing students file:', error);

    // Log error
    await prisma.uploadLogs.create({
      data: {
        file_name: req.file?.originalname || 'unknown',
        file_type: req.file?.mimetype || 'unknown',
        records_count: 0,
        status: 'error',
        error_message: error instanceof Error ? error.message : 'Unknown error'
      }
    });

    res.status(500).json({
      success: false,
      error: 'Failed to process students file',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get upload logs
router.get('/logs', async (req, res) => {
  try {
    const logs = await prisma.uploadLogs.findMany({
      orderBy: { upload_date: 'desc' }
    });
    res.json(logs);
  } catch (error) {
    console.error('Error fetching upload logs:', error);
    res.status(500).json({ error: 'Failed to fetch upload logs' });
  }
});

export default router;
