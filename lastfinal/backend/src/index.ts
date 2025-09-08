import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

// Import routes
import authRoutes from './routes/auth';
import studentsRoutes from './routes/students';
import mentorsRoutes from './routes/mentors';
import counselorsRoutes from './routes/counselors';
import assessmentsRoutes from './routes/assessments';
import personalityRoutes from './routes/personality';
import portalRoutes from './routes/portal';
import uploadRoutes from './routes/upload';

// Load environment variables
dotenv.config({ path: '.env' });

// Override DATABASE_URL if not set correctly
if (!process.env.DATABASE_URL || !process.env.DATABASE_URL.startsWith('mysql://')) {
  process.env.DATABASE_URL = "mysql://root:umqOegpkXasFEDUWWUmphtajvTnzerjX@maglev.proxy.rlwy.net:38247/railway";
}

const app = express();
const PORT = process.env.PORT ? Number(process.env.PORT) : 3002;

// Initialize Prisma client
export const prisma = new PrismaClient();

// Middleware
// Disable etag/304 for API responses and prevent caching
app.set('etag', false);
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});
app.use(helmet());
app.use(cors({
  origin: (origin, cb) => {
    // Allow during development from any localhost origin or Replit domain
    if (!origin || /localhost:\d+$/.test(origin) || /replit\.dev$/.test(origin || '')) return cb(null, true);
    // In production, restrict as needed
    if (process.env.NODE_ENV === 'production' && origin !== 'https://yourdomain.com') {
      return cb(new Error('Not allowed by CORS'));
    }
    cb(null, true);
  },
  credentials: true
}));
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    database: 'Connected'
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/students', studentsRoutes);
app.use('/api/mentors', mentorsRoutes);
app.use('/api/counselors', counselorsRoutes);
app.use('/api/assessments', assessmentsRoutes);
app.use('/api/personality', personalityRoutes);
app.use('/api/portal', portalRoutes);
app.use('/api/upload', uploadRoutes);

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('Shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🔗 API Base URL: http://localhost:${PORT}/api`);
  console.log(`🔗 DATABASE_URL: ${process.env.DATABASE_URL}`);
});
