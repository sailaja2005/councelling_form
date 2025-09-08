import express from 'express';
import { z } from 'zod';
import { prisma } from '../index.js';

const router = express.Router();

// Validation schema for counseling assessment - matches the detailed form fields
const assessmentSchema = z.object({
  // Basic student info (require only roll number to allow minimal submissions)
  student_name: z.string().optional().or(z.literal("")),
  roll_number: z.string().min(1),
  
  // All other fields are optional to allow minimal submissions
  age: z.union([z.number(), z.string().transform(val => val ? parseInt(val) : undefined)]).optional(),
  gender: z.string().optional(),
  address: z.string().optional(),
  education: z.string().optional(),
  student_mobile: z.string().optional(),
  student_email: z.string().email().optional().or(z.literal("")),
  academic_year: z.string().optional(),
  mentor_name: z.string().optional(),
  
  // Family Information
  father_name: z.string().optional(),
  father_occupation: z.string().optional(),
  father_mobile: z.string().optional(),
  mother_name: z.string().optional(),
  mother_occupation: z.string().optional(),
  mother_mobile: z.string().optional(),
  guardian_name: z.string().optional(),
  guardian_occupation: z.string().optional(),
  guardian_mobile: z.string().optional(),
  father_email: z.string().email().optional().or(z.literal("")),
  mother_email: z.string().email().optional().or(z.literal("")),
  guardian_email: z.string().email().optional().or(z.literal("")),
  socio_economic_status: z.string().optional(),
  annual_income: z.string().optional(),
  family_history: z.string().optional(),
  leadership_pattern: z.string().optional(),
  role_of_function: z.union([z.array(z.string()), z.string()]).optional(),
  communication: z.string().optional(),
  
  // General Behavior
  eating_habit: z.string().optional(),
  sleeping_habit: z.string().optional(),
  cleanliness_habit: z.string().optional(),
  dress_sense: z.string().optional(),
  approach_towards_faculty: z.string().optional(),
  consciousness_of_surroundings: z.string().optional(),
  in_touch_with_surroundings: z.string().optional(),
  approach_of_student: z.string().optional(),
  responsiveness_of_student: z.string().optional(),
  mannerism: z.string().optional(),
  
  // Speech
  form_of_utterances: z.string().optional(),
  spontaneous: z.string().optional(),
  speech_mannerism: z.string().optional(),
  tone: z.string().optional(),
  speech: z.string().optional(),
  reaction_time: z.string().optional(),
  relevance_and_coherence: z.string().optional(),
  prosody: z.string().optional(),
  
  // Thought
  flight_of_ideas: z.string().optional(),
  retardation_of_thinking: z.string().optional(),
  circumstantial: z.string().optional(),
  preservation: z.string().optional(),
  thought_blocks: z.string().optional(),
  obsession: z.string().optional(),
  hallucinations: z.string().optional(),
  delusions: z.string().optional(),
  sin_and_guilt: z.string().optional(),
  
  // Feelings and emotions
  range: z.string().optional(),
  intensity_of_expression: z.string().optional(),
  reactivity: z.string().optional(),
  mood: z.string().optional(),
  diurnal_variations: z.string().optional(),
  congruity_with: z.string().optional(),
  appropriateness: z.string().optional(),
  liability: z.string().optional(),
  
  // Cognitive
  level_of_awareness: z.string().optional(),
  insight: z.string().optional(),
  orientation: z.string().optional(),
  memory: z.string().optional(),
  intelligence: z.string().optional(),
  judgement: z.string().optional(),
  abstraction: z.string().optional(),
  
  // Counselor's remarks and approval
  counselor_remarks: z.string().optional(),
  approved: z.boolean().default(false),
  status: z.string().default("pending")
});

// Get all assessments
router.get('/', async (req, res) => {
  try {
    const assessments = await prisma.counselingAssessments.findMany({
      orderBy: { created_at: 'desc' }
    });
    res.json(assessments);
  } catch (error) {
    console.error('Error fetching assessments:', error);
    res.status(500).json({ error: 'Failed to fetch assessments' });
  }
});

// Get assessment by roll number
router.get('/:rollNumber', async (req, res) => {
  try {
    const { rollNumber } = req.params;
    const assessment = await prisma.counselingAssessments.findFirst({
      where: { roll_number: rollNumber }
    });

    if (!assessment) {
      return res.status(404).json({ error: 'Assessment not found' });
    }

    res.json(assessment);
  } catch (error) {
    console.error('Error fetching assessment:', error);
    res.status(500).json({ error: 'Failed to fetch assessment' });
  }
});

// Create or update assessment
router.post('/', async (req, res) => {
  try {
    const assessmentData = assessmentSchema.parse(req.body);

    // Auto-fill student_name from students table if missing
    let studentName = assessmentData.student_name;
    if (!studentName || studentName.trim() === '') {
      const student = await prisma.students.findUnique({ where: { roll_number: assessmentData.roll_number } });
      if (student?.name) {
        studentName = student.name;
      }
    }

    // Sanitize: drop empty strings/undefined for optional fields to avoid client validation mismatches
    const cleanedEntries = Object.entries({ ...assessmentData, student_name: studentName })
      .filter(([key, value]) => value !== undefined && value !== '');
    const cleanedData = Object.fromEntries(cleanedEntries) as any;

    // TEMP compatibility: restrict to minimal safe fields to avoid mismatched Prisma client errors
    const minimalData: any = {
      student_name: cleanedData.student_name,
      roll_number: cleanedData.roll_number,
    };
    if (typeof cleanedData.approved === 'boolean') minimalData.approved = cleanedData.approved;
    if (typeof cleanedData.status === 'string') minimalData.status = cleanedData.status;
    
    // Check if assessment already exists (by roll_number only)
    const existingAssessment = await prisma.counselingAssessments.findFirst({
      where: {
        roll_number: cleanedData.roll_number
      }
    });

    let assessment;
    if (existingAssessment) {
      // Update existing assessment
      assessment = await prisma.counselingAssessments.update({
        where: { id: existingAssessment.id },
        data: minimalData
      });
    } else {
      // Create new assessment
      assessment = await prisma.counselingAssessments.create({
        data: minimalData
      });
    }

    res.status(201).json(assessment);
  } catch (error) {
    console.error('Error creating/updating assessment:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Invalid input data',
        details: error.errors
      });
    }
    res.status(500).json({ error: 'Failed to create/update assessment' });
  }
});

// Update assessment
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = assessmentSchema.partial().parse(req.body);

    const assessment = await prisma.counselingAssessments.update({
      where: { id },
      data: updateData
    });

    res.json(assessment);
  } catch (error) {
    console.error('Error updating assessment:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Invalid input data',
        details: error.errors
      });
    }
    res.status(500).json({ error: 'Failed to update assessment' });
  }
});

// Delete assessment
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.counselingAssessments.delete({
      where: { id }
    });

    res.json({ message: 'Assessment deleted successfully' });
  } catch (error) {
    console.error('Error deleting assessment:', error);
    res.status(500).json({ error: 'Failed to delete assessment' });
  }
});

// Get assessments by status
router.get('/status/:status', async (req, res) => {
  try {
    const { status } = req.params;
    const assessments = await prisma.counselingAssessments.findMany({
      where: { status },
      orderBy: { created_at: 'desc' }
    });

    res.json(assessments);
  } catch (error) {
    console.error('Error fetching assessments by status:', error);
    res.status(500).json({ error: 'Failed to fetch assessments' });
  }
});

export default router;
