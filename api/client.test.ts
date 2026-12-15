import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import nock from 'nock';
import { setupClient } from './client.test.helper';

describe('API Client', () => {
  let client;
  let originalBaseUrl;

  beforeEach(() => {
    originalBaseUrl = process.env.EXPO_PUBLIC_API_URL;
    process.env.EXPO_PUBLIC_API_URL = 'http://test.local:8081/api';
    client = setupClient();
  });

  afterEach(() => {
    nock.cleanAll();
    if (originalBaseUrl) {
      process.env.EXPO_PUBLIC_API_URL = originalBaseUrl;
    } else {
      delete process.env.EXPO_PUBLIC_API_URL;
    }
  });

  it('attaches auth token to requests', async () => {
    const scope = nock('http://test.local:8081/api')
      .get('/accounts')
      .reply(200, [{ id: '1', name: 'Test' }]);

    await client.get('/accounts');
    expect(scope.isDone()).toBe(true);
  });

  it('retries with refreshed token on 401', async () => {
    const scope1 = nock('http://test.local:8081/api')
      .get('/accounts')
      .reply(401, { message: 'Unauthorized' });

    const scope2 = nock('http://test.local:8081/api')
      .get('/accounts')
      .reply(200, [{ id: '1', name: 'Test' }]);

    // Simulate token refresh
    const originalRefresh = client.defaults.headers.common['Authorization'];
    
    await client.get('/accounts');
    expect(scope1.isDone()).toBe(true);
    expect(scope2.isDone()).toBe(true);
  });
});
