import mongoose from 'mongoose';

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'जॉब का शीर्षक आवश्यक है'],
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    employer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'श्रेणी आवश्यक है।'],
      index: true,
    },
    price: {
      type: Number,
      required: [true, 'कीमत आवश्यक है'],
      min: 0,
    },
    location: {
      type: String,
      default: '',
    },
    skill: {
      type: String,
      default: '',
    },
    unit: {
      type: String,
      default: '',
      trim: true,
    },
    requirements: {
      type: [String],
      default: [],
    },
    startTime: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'suspended'],
      default: 'approved',
      index: true,
    },
    featured: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

jobSchema.index({ status: 1, createdAt: -1 });
jobSchema.index({ title: 'text', skill: 'text', location: 'text' });
jobSchema.index({ employer: 1, createdAt: -1 });
jobSchema.index({ category: 1, status: 1 });
jobSchema.index({ location: 1, status: 1 });

const Job = mongoose.model('Job', jobSchema);

export default Job;