import Category from '../models/Category.js';
import asyncHandler from '../utils/asyncHandler.js';

export const listCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ active: true })
    .sort({ sortOrder: 1, name: 1 })
    .select('name slug icon')
    .lean();

  res.json({
    categories: categories.map((c) => ({ _id: c._id, name: c.name, slug: c.slug, icon: c.icon })),
  });
});