import express from 'express';
import { z } from 'zod';
import { prisma } from '../index.js';

const router = express.Router();

// Validation schema
const mentorSchema = z.object({
  name: z.string().min(1),
  employee_id: z.string().optional(),
  department: z.string().optional(),
  gmail: z.string().email().optional()
});

// Get all mentors
router.get('/', async (req, res) => {
  try {
    const mentors = await prisma.mentors.findMany({
      orderBy: { created_at: 'desc' }
    });
    res.json(mentors);
  } catch (error) {
    console.error('Error fetching mentors:', error);
    res.status(500).json({ error: 'Failed to fetch mentors' });
  }
});

// Get mentor by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const mentor = await prisma.mentors.findUnique({
      where: { id }
    });

    if (!mentor) {
      return res.status(404).json({ error: 'Mentor not found' });
    }

    res.json(mentor);
  } catch (error) {
    console.error('Error fetching mentor:', error);
    res.status(500).json({ error: 'Failed to fetch mentor' });
  }
});

// Create new mentor
router.post('/', async (req, res) => {
  try {
    const mentorData = mentorSchema.parse(req.body);
    
    const mentor = await prisma.mentors.create({
      data: mentorData
    });

    res.status(201).json(mentor);
  } catch (error) {
    console.error('Error creating mentor:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Invalid input data',
        details: error.errors
      });
    }
    res.status(500).json({ error: 'Failed to create mentor' });
  }
});

// Update mentor
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = mentorSchema.partial().parse(req.body);

    const mentor = await prisma.mentors.update({
      where: { id },
      data: updateData
    });

    res.json(mentor);
  } catch (error) {
    console.error('Error updating mentor:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Invalid input data',
        details: error.errors
      });
    }
    res.status(500).json({ error: 'Failed to update mentor' });
  }
});

// Delete mentor
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.mentors.delete({
      where: { id }
    });

    res.json({ message: 'Mentor deleted successfully' });
  } catch (error) {
    console.error('Error deleting mentor:', error);
    res.status(500).json({ error: 'Failed to delete mentor' });
  }
});

export default router;
