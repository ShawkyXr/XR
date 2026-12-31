import mongoose from 'mongoose';
import { MONGODB_URI } from './constants';

const connectToDatabase = async (): Promise<void> => {
    await mongoose.connect(MONGODB_URI!);
    console.log('Connected to MongoDB');
};

export default connectToDatabase;