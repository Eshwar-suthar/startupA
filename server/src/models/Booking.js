import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    // Optional: an employer can book a worker straight from their profile even
    // when no job has been posted yet, so this must not be required.
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      default: null,
    },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      default: null,
    },
    worker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    employer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'work_started', 'completed', 'verified', 'cancelled'],
      default: 'pending',
      index: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    date: {
      type: String,
      default: '',
    },
    startTime: {
      type: String,
      default: '',
    },
    location: {
      type: String,
      default: '',
    },
    note: {
      type: String,
      default: '',
    },
    workStartedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    rewarded: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

bookingSchema.index({ worker: 1, employer: 1 });
bookingSchema.index({ status: 1, createdAt: -1 });

const Booking = mongoose.model('Booking', bookingSchema);

export default Booking;