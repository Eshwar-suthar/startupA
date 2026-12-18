import mongoose from 'mongoose';

const siteStatSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'site',
      unique: true,
    },
    totalVisits: {
      type: Number,
      default: 0,
      min: 0,
    },
    uniqueVisitors: {
      type: Number,
      default: 0,
      min: 0,
    },
    todayVisits: {
      type: Number,
      default: 0,
      min: 0,
    },
    // YYYY-MM-DD (UTC) used to reset todayVisits when the day changes
    todayDate: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

const SiteStat = mongoose.model('SiteStat', siteStatSchema);

export const getOrCreateSiteStat = async () => {
  let stat = await SiteStat.findOne({ key: 'site' });
  if (!stat) {
    stat = await SiteStat.create({ key: 'site' });
  }
  return stat;
};

export default SiteStat;
