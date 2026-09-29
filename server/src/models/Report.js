import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    targetType: {
      type: String,
      enum: ['job', 'user'],
      required: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    reason: {
      type: String,
      required: [true, 'रिपोर्ट का कारण आवश्यक है'],
    },
    details: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['open', 'investigated', 'closed'],
      default: 'open',
      index: true,
    },
    actionNote: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

reportSchema.index({ reporter: 1, targetType: 1, targetId: 1 }, { unique: true });

const Report = mongoose.model('Report', reportSchema);

export default Report;