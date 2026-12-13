import assert from 'node:assert/strict';
import test from 'node:test';
import { assertRemoteMongoUri } from '../src/config/mongoUri.js';

test('accepts a remote MongoDB seed list', () => {
  const uri = 'mongodb://user:password@db-00.example.net:27017,db-01.example.net:27017/app?tls=true';
  assert.equal(assertRemoteMongoUri(uri), uri);
});

test('accepts a remote MongoDB SRV URI', () => {
  const uri = 'mongodb+srv://user:password@cluster.example.net/app';
  assert.equal(assertRemoteMongoUri(uri), uri);
});

test('rejects local MongoDB hosts', () => {
  for (const uri of [
    'mongodb://localhost:27017/app',
    'mongodb://localhost.:27017/app',
    'mongodb://127.0.0.1:27017/app',
    'mongodb://127.1:27017/app',
    'mongodb://[::1]:27017/app',
    'mongodb://db.example.net:27017,localhost:27017/app',
  ]) {
    assert.throws(() => assertRemoteMongoUri(uri), /Local MongoDB is disabled/);
  }
});

test('rejects missing, placeholder, and malformed MongoDB URIs', () => {
  for (const uri of [undefined, '', 'mongodb+srv://<cluster>/app', 'https://db.example.net/app']) {
    assert.throws(() => assertRemoteMongoUri(uri));
  }
});
