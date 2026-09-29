import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['PURCHASE', 'EARN', 'USE', 'REFUND', 'ADMIN_ADJUSTMENT', 'BONUS', 'REWARD'],
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    balanceBefore: {
      type: Number,
      default: 0,
    },
    balanceAfter: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['completed', 'pending', 'failed', 'refunded'],
      default: 'completed',
      index: true,
    },
    description: {
      type: String,
      default: '',
    },
    refType: {
      type: String,
      default: '',
    },
    refId: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    uniqueKey: {
      type: String,
      unique: true,
      sparse: true,
    },
  },
  { timestamps: true }
);

transactionSchema.index({ user: 1, createdAt: -1 });

const Transaction = mongoose.model('Transaction', transactionSchema);

export default Transaction;