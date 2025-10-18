import express, { urlencoded } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import authRoutes from './routes/auth.route.js';
import projectRoutes from './routes/project.route.js';
import taskRoutes from './routes/task.route.js';
import activityLogRoutes from './routes/activityLog.route.js';
import path from 'path';

dotenv.config();

// Validate critical environment variables
if (!process.env.JWT_SECRET) {
    console.error('CRITICAL ERROR: JWT_SECRET is not defined in .env file');
    process.exit(1);
}

const __dirname = path.resolve();

const app = express();

app.use(express.json())
app.use(urlencoded({ extended: true }));


const allowedOrigins = process.env.FRONTEND_URL || 'http://localhost:5173';

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
}));
 



const PORT = process.env.PORT || 5000;

//routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/projects', projectRoutes);
app.use('/api/v1/tasks', taskRoutes);
app.use('/api/v1/activitylogs', activityLogRoutes);

app.use(express.static(path.join(__dirname, 'frontend/dist')));

app.get(/^\/(?!api).*/, (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend/dist/index.html'));
});

app.listen(PORT,() =>{
    console.log(`Server is running on port ${PORT}`);
}).on('error', (err) => {
    console.error('Server failed to start:', err);
    process.exit(1);
}); 

connectDB();