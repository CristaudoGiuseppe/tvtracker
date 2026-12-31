import { it, expect } from 'vitest';
import { GET } from '../src/app/health/route';

it('GET /health returns 200', () => {
  expect(GET().status).toBe(200);
});
