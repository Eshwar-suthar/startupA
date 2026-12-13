import assert from 'node:assert/strict';
import test from 'node:test';
import adminRoutes from '../src/routes/admin.js';
import { listCategories } from '../src/controllers/adminController.js';
import Category from '../src/models/Category.js';
import Job from '../src/models/Job.js';

test('admin category list route is registered separately from public categories', () => {
  const layer = adminRoutes.stack.find((item) => item.route?.path === '/categories');
  assert.ok(layer);
  assert.equal(layer.route.methods.get, true);
});

test('admin category list includes inactive categories and job counts without connecting to MongoDB', async () => {
  const originalFind = Category.find;
  const originalCountDocuments = Category.countDocuments;
  const originalAggregate = Job.aggregate;
  const category = {
    _id: 'category-id',
    name: 'Carpenter',
    description: 'Woodwork',
    active: false,
  };
  let observedQuery;
  let observedPipeline;

  try {
    Category.find = (query) => {
      observedQuery = query;
      return {
        sort() {
          return this;
        },
        skip() {
          return this;
        },
        limit() {
          return this;
        },
        lean: async () => [category],
      };
    };
    Category.countDocuments = async () => 1;
    Job.aggregate = async (pipeline) => {
      observedPipeline = pipeline;
      return [{ _id: category._id, count: 3 }];
    };

    let response;
    await listCategories(
      { query: { active: 'false', page: '1', limit: '50' } },
      { json: (body) => (response = body) },
      (error) => {
        throw error;
      },
    );

    assert.deepEqual(observedQuery, { active: false });
    assert.deepEqual(observedPipeline[0].$match.category.$in, [category._id]);
    assert.equal(response.categories[0].active, false);
    assert.equal(response.categories[0].jobsCount, 3);
    assert.equal(response.total, 1);
  } finally {
    Category.find = originalFind;
    Category.countDocuments = originalCountDocuments;
    Job.aggregate = originalAggregate;
  }
});

test('category schema supports descriptions while keeping old documents compatible', () => {
  const category = new Category({ name: 'Painter', slug: 'painter' });
  assert.equal(category.description, '');

  const described = new Category({
    name: 'Plumber',
    slug: 'plumber',
    description: 'Pipe repair',
  });
  assert.equal(described.description, 'Pipe repair');
});
