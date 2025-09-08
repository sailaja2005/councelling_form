import express from 'express';
import { z } from 'zod';
import { prisma } from '../index.js';

const router = express.Router();

// Validation schemas
const portalDataSchema = z.object({
  name: z.string(),
  roll_no: z.string(),
  test_status: z.string().default("Pending"),
  test_completion_date: z.string().transform((str) => str ? new Date(str) : undefined).optional()
});

// Get admin portal data
router.get('/admin', async (req, res) => {
  try {
    const portalData = await prisma.adminPortalData.findMany({
      orderBy: { created_at: 'desc' }
    });
    res.json(portalData);
  } catch (error) {
    console.error('Error fetching admin portal data:', error);
    res.status(500).json({ error: 'Failed to fetch admin portal data' });
  }
});

// Get mentor portal data
router.get('/mentor', async (req, res) => {
  try {
    const portalData = await prisma.mentorPortalData.findMany({
      orderBy: { created_at: 'desc' }
    });
    res.json(portalData);
  } catch (error) {
    console.error('Error fetching mentor portal data:', error);
    res.status(500).json({ error: 'Failed to fetch mentor portal data' });
  }
});

// Update admin portal data
router.put('/admin/:rollNo', async (req, res) => {
  try {
    const { rollNo } = req.params;
    const updateData = portalDataSchema.partial().parse(req.body);

    console.log('🔄 Updating admin portal data for roll:', rollNo, 'with data:', updateData);

    // Check if record exists
    const existingRecord = await prisma.adminPortalData.findUnique({
      where: { roll_no: rollNo }
    });

    let result;
    if (existingRecord) {
      // Update existing record
      result = await prisma.adminPortalData.update({
        where: { roll_no: rollNo },
        data: {
          ...updateData,
          updated_at: new Date()
        }
      });
      console.log('✅ Admin portal data updated:', result);
    } else {
      // Create new record
      result = await prisma.adminPortalData.create({
        data: {
          ...updateData,
          roll_no: rollNo
        }
      });
      console.log('✅ Admin portal data created:', result);
    }

    res.json(result);
  } catch (error) {
    console.error('❌ Error updating admin portal data:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Invalid input data',
        details: error.errors
      });
    }
    res.status(500).json({ error: 'Failed to update admin portal data' });
  }
});

// Update mentor portal data
router.put('/mentor/:rollNo', async (req, res) => {
  try {
    const { rollNo } = req.params;
    const updateData = portalDataSchema.partial().parse(req.body);

    console.log('🔄 Updating mentor portal data for roll:', rollNo, 'with data:', updateData);

    // Check if record exists
    const existingRecord = await prisma.mentorPortalData.findUnique({
      where: { roll_no: rollNo }
    });

    let result;
    if (existingRecord) {
      // Update existing record
      result = await prisma.mentorPortalData.update({
        where: { roll_no: rollNo },
        data: {
          ...updateData,
          updated_at: new Date()
        }
      });
      console.log('✅ Mentor portal data updated:', result);
    } else {
      // Create new record
      result = await prisma.mentorPortalData.create({
        data: {
          ...updateData,
          roll_no: rollNo
        }
      });
      console.log('✅ Mentor portal data created:', result);
    }

    res.json(result);
  } catch (error) {
    console.error('❌ Error updating mentor portal data:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Invalid input data',
        details: error.errors
      });
    }
    res.status(500).json({ error: 'Failed to update mentor portal data' });
  }
});

// Get portal data by roll number
router.get('/admin/:rollNo', async (req, res) => {
  try {
    const { rollNo } = req.params;
    const portalData = await prisma.adminPortalData.findUnique({
      where: { roll_no: rollNo }
    });

    if (!portalData) {
      return res.status(404).json({ error: 'Portal data not found' });
    }

    res.json(portalData);
  } catch (error) {
    console.error('Error fetching admin portal data:', error);
    res.status(500).json({ error: 'Failed to fetch portal data' });
  }
});

// Get mentor portal data by roll number
router.get('/mentor/:rollNo', async (req, res) => {
  try {
    const { rollNo } = req.params;
    const portalData = await prisma.mentorPortalData.findUnique({
      where: { roll_no: rollNo }
    });

    if (!portalData) {
      return res.status(404).json({ error: 'Portal data not found' });
    }

    res.json(portalData);
  } catch (error) {
    console.error('Error fetching mentor portal data:', error);
    res.status(500).json({ error: 'Failed to fetch portal data' });
  }
});

export default router;

// Admin-only: Clear all data (for testing)
router.post('/admin/clear', async (req, res) => {
  try {
    await prisma.$transaction([
      prisma.counselingAssessments.deleteMany(),
      prisma.students.deleteMany(),
      prisma.mentors.deleteMany(),
      prisma.counselors.deleteMany(),
      prisma.credentials.deleteMany(),
      prisma.validEmails.deleteMany(),
      prisma.uploadLogs.deleteMany(),
      prisma.adminPortalData.deleteMany(),
      prisma.mentorPortalData.deleteMany(),
      prisma.personalityQuestions.deleteMany(),
      prisma.personalityResponses.deleteMany(),
      prisma.personalityResults.deleteMany(),
    ]);
    res.json({ success: true });
  } catch (error) {
    console.error('Error clearing data:', error);
    res.status(500).json({ success: false, error: 'Failed to clear data' });
  }
});
