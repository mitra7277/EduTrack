import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    rollNumber: {
      type: String,
      required: true,
      trim: true,
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
      default: null,
    },
    semester: {
      type: Number,
      required: true,
    },
    section: {
      type: String,
      enum: ['A', 'B', 'C', 'D', 'E'],
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['present', 'absent', 'leave'],
      required: true,
    },
    remarks: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

attendanceSchema.pre('validate', function syncStudentReferences() {
  if (this.student && !this.studentId) {
    this.studentId = this.student;
  }

  if (this.studentId && !this.student) {
    this.student = this.studentId;
  }
});

// Index for quick queries
attendanceSchema.index({ student: 1, subject: 1, semester: 1 });
attendanceSchema.index({ studentId: 1, subject: 1, date: 1 });
attendanceSchema.index({ student: 1, date: 1 });
attendanceSchema.index({ section: 1, subject: 1, date: 1 });

export default mongoose.model('Attendance', attendanceSchema);
