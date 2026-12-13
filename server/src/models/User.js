import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'नाम आवश्यक है'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'ईमेल आवश्यक है'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    mobile: {
      type: String,
      required: [true, 'मोबाइल नंबर आवश्यक है'],
      unique: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'पासवर्ड आवश्यक है'],
      select: false,
    },
    role: {
      type: String,
      enum: ['worker', 'employer', 'admin'],
      default: 'worker',
    },
    status: {
      type: String,
      enum: ['active', 'suspended', 'banned'],
      default: 'active',
    },
    verified: {
      type: Boolean,
      default: false,
    },
    avatar: {
      type: String,
      default: '',
    },
    companyName: {
      type: String,
      default: '',
    },
    village: {
      type: String,
      default: '',
    },
    city: {
      type: String,
      default: '',
    },
    district: {
      type: String,
      default: '',
    },
    skills: {
      type: [String],
      default: [],
    },
    experience: {
      type: String,
      default: '',
    },
    availability: {
      type: String,
      enum: ['available', 'not_available', 'busy'],
      default: 'available',
    },
    bio: {
      type: String,
      default: '',
    },
    preferences: {
      notifyEmail: { type: Boolean, default: true },
      notifySms: { type: Boolean, default: true },
    },
    passwordResetToken: {
      type: String,
      default: undefined,
    },
    passwordResetExpires: {
      type: Date,
      default: undefined,
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function preSaveHashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  return next();
});

userSchema.methods.matchPassword = async function matchPassword(enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password || '');
};

userSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.password;
    delete ret.passwordResetToken;
    delete ret.passwordResetExpires;
    ret.id = ret._id;
    return ret;
  },
});

const User = mongoose.model('User', userSchema);

export default User;