import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env'), override: true });
dotenv.config({ path: path.resolve(process.cwd(), '.env'), override: true });

let MONGODB_URI = process.env.MONGODB_URI;

if (MONGODB_URI && (MONGODB_URI.includes(':27017/?') || MONGODB_URI.endsWith(':27017/'))) {
  MONGODB_URI = MONGODB_URI.replace(':27017/?', ':27017/itprepbd?').replace(':27017/', ':27017/itprepbd');
}

if (!MONGODB_URI || MONGODB_URI.includes('<password>') || MONGODB_URI.includes('<db_password>')) {
  console.error('❌ Error: Valid MONGODB_URI is not set in backend/.env');
  process.exit(1);
}

const QuestionSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  subject: { type: String, required: true },
  topic: { type: String, required: true },
  question: { type: String, required: true },
  options: [{ type: String }],
  correctAnswer: { type: String, required: true },
  explanation: { type: String, default: '' },
  difficulty: { type: String, default: 'Medium' },
  tags: [{ type: String }],
  source: { type: String, default: '' },
  pastExams: [{ type: String }],
  createdAt: { type: Date, default: Date.now },
});

const SubjectSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true, unique: true },
  code: { type: String, default: '' },
  description: { type: String, default: '' },
  iconName: { type: String, default: 'BookOpen' },
  color: { type: String, default: 'blue' },
  order: { type: Number, default: 0 },
});

const TopicSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  subjectId: { type: String, required: true, index: true },
  name: { type: String, required: true },
  description: { type: String, default: '' },
  order: { type: Number, default: 0 },
});

const Question = mongoose.models.Question || mongoose.model('Question', QuestionSchema, 'questions');
const Subject = mongoose.models.Subject || mongoose.model('Subject', SubjectSchema, 'subjects');
const Topic = mongoose.models.Topic || mongoose.model('Topic', TopicSchema, 'topics');

async function seed() {
  try {
    const uri = MONGODB_URI!;
    console.log('Connecting to MongoDB Atlas at:', uri.replace(/:([^:@]+)@/, ':****@'));
    await mongoose.connect(uri);
    console.log(' Connected to MongoDB Atlas cluster!');

    // Verify current collections in MongoDB Atlas
    const subjectsCount = await Subject.countDocuments();
    const topicsCount = await Topic.countDocuments();
    const questionsCount = await Question.countDocuments();

    console.log(`✅ MongoDB Atlas database "itprepbd" status:`);
    console.log(`   - Subjects in DB: ${subjectsCount}`);
    console.log(`   - Topics in DB: ${topicsCount}`);
    console.log(`   - Questions in DB: ${questionsCount}`);

    await mongoose.disconnect();
    console.log('Done!');
  } catch (err: any) {
    console.error('❌ Seeding failed:', err.message);
    process.exit(1);
  }
}

seed();
