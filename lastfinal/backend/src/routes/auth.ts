import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../index.js';

const router = express.Router();

// Validation schemas
const loginSchema = z.object({
  gmail: z.string().email(),
  password: z.string().min(1),
  role: z.enum(['admin', 'counselor', 'mentor', 'student'])
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6)
});

// Login endpoint
router.post('/login', async (req, res) => {
  try {
    const { gmail, password, role } = loginSchema.parse(req.body);

    console.log('🔐 Authenticating user:', { gmail, role });

    // Find user credentials
    const credentials = await prisma.credentials.findFirst({
      where: { gmail, role }
    });

    if (!credentials) {
      console.log('❌ No credentials found');
      return res.status(401).json({ 
        success: false, 
        error: 'Invalid credentials' 
      });
    }

    // Check password using bcrypt
    const passwordMatch = await bcrypt.compare(password, credentials.password);
    
    console.log('👤 User data:', {
      id: credentials.id,
      gmail: credentials.gmail,
      role: credentials.role,
      password_changed: credentials.password_changed,
      has_original_password: !!credentials.original_password,
      password_match: passwordMatch
    });

    if (!passwordMatch) {
      console.log('❌ Password mismatch');
      return res.status(401).json({ 
        success: false, 
        error: 'Invalid password' 
      });
    }

    // Handle migration: if original_password doesn't exist, set it to current password
    if (!credentials.original_password) {
      console.log('🔄 Migrating user - setting original_password');
      await prisma.credentials.update({
        where: { id: credentials.id },
        data: { original_password: credentials.password }
      });
      credentials.original_password = credentials.password;
    }

    // Determine if this is the original Excel password or the new password
    const isUsingOriginalPassword = credentials.original_password && await bcrypt.compare(password, credentials.original_password);
    const isUsingNewPassword = credentials.password_changed && !isUsingOriginalPassword;
    
    // Logic for password change requirement:
    // 1. If password_changed is false (first time login) -> require password change
    // 2. If using original password (even after changing) -> require password change (forgot password scenario)
    // 3. If using new password -> allow direct access
    const requiresPasswordChange = !credentials.password_changed || isUsingOriginalPassword;

    console.log('✅ Authentication successful:', {
      password_changed: credentials.password_changed,
      isUsingOriginalPassword,
      isUsingNewPassword,
      requiresPasswordChange,
      currentPassword: credentials.password,
      originalPassword: credentials.original_password
    });

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: credentials.id, 
        gmail: credentials.gmail, 
        role: credentials.role 
      },
      process.env.JWT_SECRET!,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      requiresPasswordChange,
      user: {
        id: credentials.id,
        gmail: credentials.gmail,
        role: credentials.role
      },
      token
    });

  } catch (error) {
    console.error('Authentication error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Invalid input data',
        details: error.errors
      });
    }
    res.status(500).json({
      success: false,
      error: 'Authentication failed'
    });
  }
});

// Change password endpoint
router.post('/change-password', async (req, res) => {
  try {
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
    const userId = req.body.userId; // This should come from JWT token in production

    console.log('🔑 Changing password for user:', userId);

    const credentials = await prisma.credentials.findUnique({
      where: { id: userId }
    });

    if (!credentials) {
      console.log('❌ User not found');
      return res.status(404).json({ 
        success: false, 
        error: 'User not found' 
      });
    }

    console.log('👤 User data before password change:', {
      currentPassword: credentials.password,
      originalPassword: credentials.original_password,
      passwordChanged: credentials.password_changed
    });

    // Allow both current DB password and original Excel password for forgot-password flow
    const matchesCurrent = await bcrypt.compare(currentPassword, credentials.password);
    const matchesOriginal = !!credentials.original_password && await bcrypt.compare(currentPassword, credentials.original_password);
    if (!matchesCurrent && !matchesOriginal) {
      console.log('❌ Password provided does not match current or original password');
      return res.status(401).json({ success: false, error: 'Current/Original password is incorrect' });
    }

    // Hash the new password before storing
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    
    // Preserve the original password and update only the current password
    const updateData: any = {
      password: hashedNewPassword,
      password_changed: true,
      updated_at: new Date()
    };

    // Only set original_password if it doesn't exist (for migration). Preserve otherwise.
    if (!credentials.original_password) {
      updateData.original_password = matchesOriginal ? currentPassword : credentials.password;
    }

    console.log('🔄 Updating password with data:', updateData);

    const success = await prisma.credentials.update({
      where: { id: userId },
      data: updateData
    });

    console.log('✅ Password change result:', !!success);

    res.json({ success: true });

  } catch (error) {
    console.error('Password change error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Invalid input data',
        details: error.errors
      });
    }
    res.status(500).json({
      success: false,
      error: 'Failed to change password'
    });
  }
});

// Verify token endpoint
router.get('/verify', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ success: false, error: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    
    const user = await prisma.credentials.findUnique({
      where: { id: decoded.userId },
      select: { id: true, gmail: true, role: true }
    });

    if (!user) {
      return res.status(401).json({ success: false, error: 'User not found' });
    }

    res.json({ success: true, user });

  } catch (error) {
    res.status(401).json({ success: false, error: 'Invalid token' });
  }
});

// Forget password endpoint
router.post('/forgot-password', async (req, res) => {
  try {
    const { gmail, role } = z.object({
      gmail: z.string().email(),
      role: z.enum(['admin', 'counselor', 'mentor', 'student'])
    }).parse(req.body);

    console.log('🔑 Processing forgot password for:', { gmail, role });

    // Find user credentials
    const credentials = await prisma.credentials.findFirst({
      where: { gmail, role }
    });

    if (!credentials) {
      console.log('❌ No credentials found');
      return res.status(404).json({ 
        success: false, 
        error: 'No account found with this email and role' 
      });
    }

    // Get the original password from the database (this is the plain text version)
    const originalPasswordPlain = credentials.original_password || 'admin123';
    
    // Hash the original password for database storage
    const hashedOriginalPassword = await bcrypt.hash(originalPasswordPlain, 10);
    
    // Reset password to hashed original password and mark as not changed
    await prisma.credentials.update({
      where: { id: credentials.id },
      data: {
        password: hashedOriginalPassword,
        password_changed: false,
        updated_at: new Date()
      }
    });

    console.log('✅ Password reset successful');

    res.json({
      success: true,
      message: 'Password has been reset to your original password. You will be required to change it on next login.',
      original_password: originalPasswordPlain
    });

  } catch (error) {
    console.error('Forgot password error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Invalid input data',
        details: error.errors
      });
    }
    res.status(500).json({
      success: false,
      error: 'Failed to process password reset'
    });
  }
});

export default router;

// Additional endpoints for credentials management
router.get('/credentials', async (req, res) => {
  try {
    const creds = await prisma.credentials.findMany({
      orderBy: { created_at: 'desc' }
    });
    res.json(creds);
  } catch (error) {
    console.error('Error fetching credentials:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch credentials' });
  }
});

router.post('/credentials/bulk', async (req, res) => {
  try {
    const input = z.array(z.object({
      gmail: z.string().email(),
      password: z.string().min(1),
      role: z.enum(['admin', 'counselor', 'mentor', 'student']),
      name: z.string().optional()
    })).parse(req.body);

    // Normalize emails/roles
    const credentials = input.map(c => ({
      gmail: c.gmail.toLowerCase().trim(),
      password: c.password,
      role: c.role
    }));

    // Detect duplicates within file
    const emailCounts: Record<string, number> = {};
    for (const c of credentials) emailCounts[c.gmail] = (emailCounts[c.gmail] || 0) + 1;
    const duplicatesInFile = Object.entries(emailCounts)
      .filter(([, count]) => count > 1)
      .map(([gmail]) => gmail);

    // Detect existing in DB
    const emails = [...new Set(credentials.map(c => c.gmail))];
    const existing = await prisma.credentials.findMany({
      where: { gmail: { in: emails } },
      select: { gmail: true, role: true }
    });
    const existingByEmail = new Map(existing.map(e => [e.gmail, e.role]));
    const duplicatesInDb = credentials
      .filter(c => existingByEmail.has(c.gmail))
      .map(c => ({ gmail: c.gmail, newRole: c.role, existingRole: existingByEmail.get(c.gmail)! }));

    if (duplicatesInFile.length > 0 || duplicatesInDb.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Duplicate credentials detected',
        duplicatesInFile,
        duplicatesInDb
      });
    }

    // Insert all
    await prisma.credentials.createMany({
      data: credentials.map(c => ({
        gmail: c.gmail,
        password: c.password,
        role: c.role as any,
        password_changed: false,
        original_password: c.password,
        created_at: new Date(),
        updated_at: new Date()
      }))
    });

    res.json({ success: true, count: credentials.length });
  } catch (error) {
    console.error('Bulk credentials insert error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ success: false, error: 'Invalid input data', details: error.errors });
    }
    res.status(500).json({ success: false, error: 'Failed to insert credentials' });
  }
});
