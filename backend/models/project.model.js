import mongoose from 'mongoose';

// Timeline checkpoints set by the team leader (e.g. "Design approved", "Beta release")
const milestoneSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    dueDate: { type: Date },
    done: { type: Boolean, default: false },
    doneAt: { type: Date },
  },
  { _id: true }
);

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    meetingRoom: { type: String },
    tasks: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Task' }],
    status: {
      type: String,
      enum: ['not started', 'in progress', 'completed'],
      default: 'not started',
    },
    color: { type: String, default: '#6366f1' },
    startDate: { type: Date },
    deadline: { type: Date },
    milestones: [milestoneSchema],
  },
  { timestamps: true }
);

export default mongoose.model('Project', projectSchema);
