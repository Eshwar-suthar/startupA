import mongoose from 'mongoose';
import Message from '../models/Message.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getConversations = asyncHandler(async (req, res) => {
  const me = req.user._id;

  const conversations = await Message.aggregate([
    { $match: { $or: [{ sender: me }, { receiver: me }] } },
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: { $cond: [{ $eq: ['$sender', me] }, '$receiver', '$sender'] },
        lastMessage: { $first: '$text' },
        lastMessageAt: { $first: '$createdAt' },
        unreadCount: {
          $sum: {
            $cond: [{ $and: [{ $eq: ['$receiver', me] }, { $eq: ['$read', false] }] }, 1, 0],
          },
        },
      },
    },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'otherUser',
      },
    },
    { $unwind: '$otherUser' },
    {
      $project: {
        _id: 0,
        user: {
          _id: '$otherUser._id',
          name: '$otherUser.name',
          avatar: '$otherUser.avatar',
          role: '$otherUser.role',
        },
        lastMessage: 1,
        unreadCount: 1,
        updatedAt: '$lastMessageAt',
      },
    },
    { $sort: { updatedAt: -1 } },
  ]);

  res.json(conversations);
});

export const getMessages = asyncHandler(async (req, res) => {
  const me = req.user._id;
  const other = req.params.userId;

  if (!mongoose.isValidObjectId(other)) {
    throw new ApiError(404, 'उपयोगकर्ता नहीं मिला।');
  }
  const otherUser = await User.findById(other);
  if (!otherUser) throw new ApiError(404, 'उपयोगकर्ता नहीं मिला।');

  const messages = await Message.find({
    $or: [
      { sender: me, receiver: other },
      { sender: other, receiver: me },
    ],
  })
    .populate('sender', 'name avatar mobile')
    .populate('receiver', 'name avatar mobile')
    .sort({ createdAt: 1 });

  await Message.updateMany({ sender: other, receiver: me, read: false }, { $set: { read: true } });

  res.json({ messages });
});

export const sendMessage = asyncHandler(async (req, res) => {
  const { to, text } = req.body;
  if (!to || !text || !text.trim()) {
    throw new ApiError(422, 'प्राप्तकर्ता और मैसेज आवश्यक हैं।');
  }
  if (String(to) === String(req.user._id)) {
    throw new ApiError(400, 'आप अपने आप को मैसेज नहीं भेज सकते।');
  }
  if (!mongoose.isValidObjectId(to)) {
    throw new ApiError(400, 'प्राप्तकर्ता सही नहीं है।');
  }

  const receiver = await User.findById(to);
  if (!receiver) throw new ApiError(404, 'प्राप्तकर्ता नहीं मिला।');

  const message = await Message.create({
    sender: req.user._id,
    receiver: to,
    text: text.trim(),
  });

  res.status(201).json({ message });
});