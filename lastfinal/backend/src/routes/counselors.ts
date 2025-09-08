import express from 'express';
import { z } from 'zod';
import { prisma } from '../index.js';

const router = express.Router();

// Validation schema
const counselorSchema = z.object({
  name: z.string().min(1),
  employee_id: z.string().optional(),
  department: z.string().optional(),
  gmail: z.string().email().optional()
});

// Get all counselors
router.get('/', async (req, res) => {
  try {
    const counselors = await prisma.counselors.findMany({
      orderBy: { created_at: 'desc' }
    });
    res.json(counselors);
  } catch (error) {
    console.error('Error fetching counselors:', error);
    res.status(500).json({ error: 'Failed to fetch counselors' });
  }
});

// Get counselor by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const counselor = await prisma.counselors.findUnique({
      where: { id }
    });

    if (!counselor) {
      return res.status(404).json({ error: 'Counselor not found' });
    }

    res.json(counselor);
  } catch (error) {
    console.error('Error fetching counselor:', error);
    res.status(500).json({ error: 'Failed to fetch counselor' });
  }
});

// Create new counselor
router.post('/', async (req, res) => {
  try {
    const counselorData = counselorSchema.parse(req.body);
    
    const counselor = await prisma.counselors.create({
      data: counselorData
    });

    res.status(201).json(counselor);
  } catch (error) {
    console.error('Error creating counselor:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Invalid input data',
        details: error.errors
      });
    }
    res.status(500).json({ error: 'Failed to create counselor' });
  }
});

// Update counselor
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = counselorSchema.partial().parse(req.body);

    const counselor = await prisma.counselors.update({
      where: { id },
      data: updateData
    });

    res.json(counselor);
  } catch (error) {
    console.error('Error updating counselor:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Invalid input data',
        details: error.errors
      });
    }
    res.status(500).json({ error: 'Failed to update counselor' });
  }
});

// Delete counselor
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.counselors.delete({
      where: { id }
    });

    res.json({ message: 'Counselor deleted successfully' });
  } catch (error) {
    console.error('Error deleting counselor:', error);
    res.status(500).json({ error: 'Failed to delete counselor' });
  }
});

export default router;
