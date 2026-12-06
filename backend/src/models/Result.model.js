import mongoose from 'mongoose';

const GRADE_SCALE = [
  { min: 90, grade: 'A+', gradePoint: 10 },
  { min: 75, grade: 'A', gradePoint: 9 },
  { min: 60, grade: 'B', gradePoint: 8 },
  { min: 50, grade: 'C', gradePoint: 7 },
  { min: 33, grade: 'D', gradePoint: 6 },
];

export const calculateResultMetrics = ({
  sessionalMarks = 0,
  internalMarks = 0,
  externalMarks = 0,
}) => {
  const total = Number(sessionalMarks) + Number(internalMarks) + Number(externalMarks);
  const percentage = total;
  const gradeRule = GRADE_SCALE.find((rule) => total >= rule.min);

  return {
    totalMarks: total,
    percentage,
    grade: gradeRule?.grade || 'Fail',
    gradePoint: gradeRule?.gradePoint || 0,
  };
};

const resultSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      alias: 'studentId',
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
      alias: 'subjectId',
    },
    semester: {
      type: Number,
      required: true,
      min: 1,
      max: 8,
    },
    examType: {
      type: String,
      enum: ['Sessional', 'Final'],
      required: true,
      default: 'Final',
    },
    sessionalMarks: {
      type: Number,
      required: [true, 'Please provide sessional marks'],
      min: [0, 'Sessional marks must be at least 0'],
      max: [20, 'Sessional marks cannot exceed 20'],
    },
    internalMarks: {
      type: Number,
      required: [true, 'Please provide internal marks'],
      min: [0, 'Internal marks must be at least 0'],
      max: [30, 'Internal marks cannot exceed 30'],
    },
    externalMarks: {
      type: Number,
      required: [true, 'Please provide external marks'],
      min: [0, 'External marks must be at least 0'],
      max: [50, 'External marks cannot exceed 50'],
    },
    totalMarks: {
      type: Number,
      default: 0,
    },
    percentage: {
      type: Number,
      default: 0,
    },
    grade: {
      type: String,
      enum: ['A+', 'A', 'B', 'C', 'D', 'Fail'],
      default: 'Fail',
    },
    gradePoint: {
      type: Number,
      default: 0,
    },
    remarks: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

resultSchema.index({ student: 1, subject: 1, examType: 1, semester: 1 }, { unique: true });

resultSchema.pre('save', function syncResultMetrics() {
  const metrics = calculateResultMetrics(this);
  this.totalMarks = metrics.totalMarks;
  this.percentage = metrics.percentage;
  this.grade = metrics.grade;
  this.gradePoint = metrics.gradePoint;
});

resultSchema.pre('findOneAndUpdate', async function syncUpdatedResultMetrics() {
  const update = this.getUpdate() || {};
  const data = update.$set || update;

  if (
    data.sessionalMarks === undefined &&
    data.internalMarks === undefined &&
    data.externalMarks === undefined
  ) {
    return;
  }

  const existing = await this.model.findOne(this.getQuery()).lean();
  if (!existing) return;

  const metrics = calculateResultMetrics({
    sessionalMarks: data.sessionalMarks ?? existing.sessionalMarks,
    internalMarks: data.internalMarks ?? existing.internalMarks,
    externalMarks: data.externalMarks ?? existing.externalMarks,
  });

  if (update.$set) {
    update.$set.totalMarks = metrics.totalMarks;
    update.$set.percentage = metrics.percentage;
    update.$set.grade = metrics.grade;
    update.$set.gradePoint = metrics.gradePoint;
  } else {
    update.totalMarks = metrics.totalMarks;
    update.percentage = metrics.percentage;
    update.grade = metrics.grade;
    update.gradePoint = metrics.gradePoint;
  }
});

export default mongoose.model('Result', resultSchema);
