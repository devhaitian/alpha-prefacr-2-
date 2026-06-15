import express from 'express';
import path from 'path';
import cors from 'cors';

// Routes imports
import authRouter from './routes/auth';
import studentsRouter from './routes/students';
import paymentsRouter from './routes/payments';
import coursesRouter from './routes/courses';
import eventsRouter from './routes/events';
import blogRouter from './routes/blog';
import inscriptionsRouter from './routes/inscriptions';
import syllabusRouter from './routes/syllabus';

const app = express();

// Basic Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static serving for files / receipts uploads
const uploadsPath = path.join(process.cwd(), 'uploads');
app.use('/uploads', express.static(uploadsPath));

// Health API endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    platform: 'Alpha PREFAC API Backend (Netlify Serverless Ready)'
  });
});

// Registering Modular API Routes
app.use('/api/auth', authRouter);
app.use('/api/students', studentsRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/courses', coursesRouter);
app.use('/api/events', eventsRouter);
app.use('/api/blog', blogRouter);
app.use('/api/inscriptions', inscriptionsRouter);
app.use('/api/syllabus', syllabusRouter);

// Fallback API route not found
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'Endpoint API introuvable.' });
});

export default app;
