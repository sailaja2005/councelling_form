import express from 'express';
import { z } from 'zod';
import { prisma } from '../index.js';

const router = express.Router();

// Validation schemas
const studentSchema = z.object({
  name: z.string().min(1),
  roll_number: z.string().min(1),
  age: z.number().optional(),
  gender: z.string().optional(),
  address: z.string().optional(),
  education: z.string().optional(),
  student_mobile: z.string().optional(),
  student_email: z.string().email().optional(),
  academic_year: z.string().optional(),
  mentor_name: z.string().optional()
});

// Get all students
router.get('/', async (req, res) => {
  try {
    const students = await prisma.students.findMany({
      orderBy: { created_at: 'desc' }
    });
    res.json(students);
  } catch (error) {
    console.error('Error fetching students:', error);
    res.status(500).json({ error: 'Failed to fetch students' });
  }
});

// Get student by roll number
router.get('/:rollNumber', async (req, res) => {
  try {
    const { rollNumber } = req.params;
    const student = await prisma.students.findUnique({
      where: { roll_number: rollNumber }
    });

    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    res.json(student);
  } catch (error) {
    console.error('Error fetching student:', error);
    res.status(500).json({ error: 'Failed to fetch student' });
  }
});

// Create new student
router.post('/', async (req, res) => {
  try {
    const studentData = studentSchema.parse(req.body);
    
    const student = await prisma.students.create({
      data: studentData
    });

    res.status(201).json(student);
  } catch (error) {
    console.error('Error creating student:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Invalid input data',
        details: error.errors
      });
    }
    res.status(500).json({ error: 'Failed to create student' });
  }
});

// Update student
router.put('/:rollNumber', async (req, res) => {
  try {
    const { rollNumber } = req.params;
    const updateData = studentSchema.partial().parse(req.body);

    const student = await prisma.students.update({
      where: { roll_number: rollNumber },
      data: updateData
    });

    res.json(student);
  } catch (error) {
    console.error('Error updating student:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Invalid input data',
        details: error.errors
      });
    }
    res.status(500).json({ error: 'Failed to update student' });
  }
});

// Delete student
router.delete('/:rollNumber', async (req, res) => {
  try {
    const { rollNumber } = req.params;

    await prisma.students.delete({
      where: { roll_number: rollNumber }
    });

    res.json({ message: 'Student deleted successfully' });
  } catch (error) {
    console.error('Error deleting student:', error);
    res.status(500).json({ error: 'Failed to delete student' });
  }
});

// Get students by mentor
router.get('/mentor/:mentorName', async (req, res) => {
  try {
    const { mentorName } = req.params;
    const students = await prisma.students.findMany({
      where: { mentor_name: mentorName },
      orderBy: { created_at: 'desc' }
    });

    res.json(students);
  } catch (error) {
    console.error('Error fetching students by mentor:', error);
    res.status(500).json({ error: 'Failed to fetch students' });
  }
});

export default router;
