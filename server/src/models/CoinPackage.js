import mongoose from 'mongoose';

const coinPackageSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'पैकेज का नाम आवश्यक है'],
      trim: true,
    },
    coins: {
      type: Number,
      required: [true, 'सिक्कों की संख्या आवश्यक है'],
      min: 1,
    },
    price: {
      type: Number,
      required: [true, 'कीमत आवश्यक है'],
      min: 1,
    },
    icon: {
      type: String,
      default: '🪙',
    },
    active: {
      type: Boolean,
      default: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    badge: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

const CoinPackage = mongoose.model('CoinPackage', coinPackageSchema);

export default CoinPackage;