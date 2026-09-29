import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    razorpayOrderId: {
      type: String,
      default: '',
      index: true,
    },
    razorpayPaymentId: {
      type: String,
      default: '',
      index: true,
    },
    razorpaySignature: {
      type: String,
      default: '',
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    purpose: {
      type: String,
      enum: ['coin_purchase', 'wallet_topup', 'premium', 'job_posting'],
      default: 'coin_purchase',
    },
    coins: {
      type: Number,
      default: 0,
      min: 0,
    },
    coinPackage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CoinPackage',
      default: null,
    },
    planName: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'successful', 'failed', 'refunded'],
      default: 'pending',
      index: true,
    },
    receipt: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

const Payment = mongoose.model('Payment', paymentSchema);

export default Payment;