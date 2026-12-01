import mongoose from 'mongoose';

// Fail fast instead of letting every query hang when the database is unreachable
mongoose.set('bufferCommands', false);

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 });
    console.log(`MongoDB connected (${mongoose.connection.host}/${mongoose.connection.name})`);
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    console.error('Check MONGO_URI in .env and make sure the database server is running.');
    process.exit(1);
  }
};

export default connectDB;
