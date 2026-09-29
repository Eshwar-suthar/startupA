import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'platform',
      unique: true,
    },
    // ---- Job settings ----
    jobApprovalRequired: {
      type: Boolean,
      default: false,
    },
    appliedCoinCost: {
      type: Number,
      default: 1,
      min: 1,
    },
    adminApplicationApproval: {
      type: Boolean,
      default: false,
    },
    maxActiveJobs: {
      type: Number,
      default: 50,
      min: 1,
    },
    minWalletToPost: {
      type: Boolean,
      default: false,
    },
    // ---- Coin settings ----
    coinPackagesEnabled: {
      type: Boolean,
      default: false,
    },
    earningRules: {
      coinsPerVerifiedBooking: {
        type: Number,
        default: 10,
        min: 0,
      },
      signupBonusEnabled: {
        type: Boolean,
        default: true,
      },
      signupBonusCoins: {
        type: Number,
        default: 50,
        min: 0,
      },
      referralBonusEnabled: {
        type: Boolean,
        default: false,
      },
      referralBonusCoins: {
        type: Number,
        default: 25,
        min: 0,
      },
    },
    // ---- Payment settings ----
    paymentEnabled: {
      type: Boolean,
      default: false,
    },
    razorpayKeyId: {
      type: String,
      default: '',
    },
    razorpayKeySecret: {
      type: String,
      default: '',
    },
    // ---- Platform ----
    platformName: {
      type: String,
      default: 'RozWork',
    },
    contactEmail: {
      type: String,
      default: '',
    },
    contactPhone: {
      type: String,
      default: '',
    },
    aboutText: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

const Settings = mongoose.model('Settings', settingsSchema);

export const getPlatformSettings = async () => {
  let settings = await Settings.findOne({ key: 'platform' });
  if (!settings) {
    settings = await Settings.create({ key: 'platform' });
  }
  const earning = settings.earningRules || {};
  let changed = false;
  if (Number(settings.appliedCoinCost) !== 1) {
    settings.appliedCoinCost = 1;
    changed = true;
  }
  if (settings.coinPackagesEnabled) {
    settings.coinPackagesEnabled = false;
    changed = true;
  }
  if (!earning.signupBonusEnabled || Number(earning.signupBonusCoins) !== 50) {
    settings.earningRules = { ...earning, signupBonusEnabled: true, signupBonusCoins: 50 };
    changed = true;
  }
  if (changed) await settings.save();
  return settings;
};

export default Settings;