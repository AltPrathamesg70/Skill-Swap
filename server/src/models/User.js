import mongoose from 'mongoose';

const skillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    level: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'intermediate',
    },
    blurb: { type: String, default: '' },
  },
  { _id: false },
);

const slotSchema = new mongoose.Schema(
  {
    weekday: { type: Number, required: true, min: 0, max: 6 },
    start: { type: String, required: true },
    end: { type: String, required: true },
  },
  { _id: false },
);

const badgeSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    earnedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['student', 'admin'], default: 'student' },
    college: { type: String, default: '', trim: true },
    program: { type: String, default: '', trim: true },
    year: { type: Number, min: 1, max: 6 },
    bio: { type: String, default: '', maxlength: 500 },
    avatarColor: { type: String, default: '#1e6b57' },
    canTeach: { type: [skillSchema], default: [] },
    wantToLearn: { type: [skillSchema], default: [] },
    availability: { type: [slotSchema], default: [] },
    badges: { type: [badgeSchema], default: [] },
    learnedSkills: { type: [String], default: [] },
    taughtSkills: { type: [String], default: [] },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    taughtCount: { type: Number, default: 0 },
    learnedCount: { type: Number, default: 0 },
    sessionCount: { type: Number, default: 0 },
    status: { type: String, enum: ['active', 'suspended'], default: 'active' },
    flaggedFake: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const User = mongoose.model('User', userSchema);
