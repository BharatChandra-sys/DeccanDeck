import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { Project } from '../src/models/Project.js';
import { User } from '../src/models/User.js';
import { startTestDatabase, stopTestDatabase } from './helpers/testDatabase.js';
import { createTestUser } from './helpers/testUsers.js';

let owner;
let member;
let outsider;
let projectPath;

beforeAll(startTestDatabase);

afterAll(stopTestDatabase);

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Project.deleteMany({})]);
  owner = await createTestUser('Owner');
  member = await createTestUser('Member');
  outsider = await createTestUser('Outsider');

  const created = await owner.post('/projects', { name: 'E-Commerce Platform' });
  expect(created.status).toBe(201);
  projectPath = `/projects/${created.body.data.project.id}`;
  expect((await owner.post(`${projectPath}/members`, { email: member.email })).status).toBe(201);
});

describe('creating and reading projects', () => {
  it('shows members their role without exposing password hashes', async () => {
    const res = await member.get(projectPath);
    expect(res.status).toBe(200);
    expect(res.body.data.project.role).toBe('member');
    expect(res.body.data.project.members).toEqual([
      { id: member.id, name: 'Member', email: member.email, role: 'member' },
      { id: owner.id, name: 'Owner', email: owner.email, role: 'owner' },
    ]);
    expect(res.text).not.toContain('passwordHash');
  });

  it('lists only the projects a user belongs to, one page at a time', async () => {
    await owner.post('/projects', { name: 'Second project' });

    const firstPage = await owner.get('/projects?limit=1');
    expect(firstPage.body.data.projects.map((project) => project.name)).toEqual(['Second project']);
    expect(firstPage.body.data.pagination).toEqual({ page: 1, limit: 1, total: 2, totalPages: 2 });

    expect((await member.get('/projects')).body.data.pagination.total).toBe(1);
    expect((await outsider.get('/projects')).body.data.projects).toEqual([]);
  });

  it.each([
    ['a short name', { name: 'ab' }],
    ['a client-supplied owner', { name: 'Valid name', owner: '507f1f77bcf86cd799439011' }],
    ['a missing name', {}],
  ])('rejects %s', async (_, body) => {
    expect((await owner.post('/projects', body)).status).toBe(400);
  });

  it('rejects invalid IDs and oversized pages', async () => {
    expect((await owner.get('/projects/not-an-id')).status).toBe(400);
    expect((await owner.get('/projects?limit=51')).status).toBe(400);
  });
});

describe('access control', () => {
  it('requires authentication', async () => {
    expect((await request(app).get(`/api${projectPath}`)).status).toBe(401);
  });

  it('hides a project from non-members on every route', async () => {
    const responses = [
      await outsider.get(projectPath),
      await outsider.patch(projectPath, { name: 'Taken over' }),
      await outsider.post(`${projectPath}/archive`),
      await outsider.post(`${projectPath}/members`, { email: outsider.email }),
      await outsider.delete(`${projectPath}/members/${member.id}`),
    ];
    expect(responses.map((res) => res.status)).toEqual([404, 404, 404, 404, 404]);
  });

  it('stops ordinary members from managing the project', async () => {
    const responses = [
      await member.patch(projectPath, { name: 'Taken over' }),
      await member.post(`${projectPath}/archive`),
      await member.post(`${projectPath}/members`, { email: outsider.email }),
      await member.delete(`${projectPath}/members/${owner.id}`),
    ];
    expect(responses.map((res) => res.status)).toEqual([403, 403, 403, 403]);
    expect((await Project.findOne()).name).toBe('E-Commerce Platform');
  });
});

describe('managing a project', () => {
  it('updates allowed fields only', async () => {
    const res = await owner.patch(projectPath, { name: 'Renamed' });
    expect(res.status).toBe(200);
    expect(res.body.data.project.name).toBe('Renamed');

    expect((await owner.patch(projectPath, { owner: member.id })).status).toBe(400);
    expect((await owner.patch(projectPath, {})).status).toBe(400);
  });

  it('rejects unknown users and duplicate members', async () => {
    const add = (email) => owner.post(`${projectPath}/members`, { email });
    expect((await add('nobody@example.com')).status).toBe(404);
    expect((await add(member.email)).body.error.code).toBe('ALREADY_MEMBER');
  });

  it('adds a member once when two requests arrive together', async () => {
    const add = () => owner.post(`${projectPath}/members`, { email: outsider.email });
    const results = await Promise.all([add(), add()]);
    expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
    expect((await Project.findOne()).members).toHaveLength(3);
  });

  it('rejects a save based on a stale copy', async () => {
    const [first, second] = [await Project.findOne(), await Project.findOne()];
    first.name = 'First change';
    await first.save();
    second.description = 'Second change';
    await expect(second.save()).rejects.toThrow(expect.objectContaining({ name: 'VersionError' }));
  });

  it('removes a member, who then loses access', async () => {
    expect((await owner.delete(`${projectPath}/members/${member.id}`)).status).toBe(200);
    expect((await member.get(projectPath)).status).toBe(404);
    expect((await owner.delete(`${projectPath}/members/${member.id}`)).status).toBe(404);
  });

  it('never removes the owner', async () => {
    const res = await owner.delete(`${projectPath}/members/${owner.id}`);
    expect(res.status).toBe(409);
    expect((await owner.get(projectPath)).status).toBe(200);
  });

  it('keeps archived projects readable but unchangeable', async () => {
    expect((await owner.post(`${projectPath}/archive`)).status).toBe(200);
    expect((await member.get(projectPath)).status).toBe(200);

    const update = await owner.patch(projectPath, { name: 'Too late' });
    expect(update.status).toBe(409);
    expect(update.body.error.code).toBe('PROJECT_ARCHIVED');

    expect((await owner.get('/projects')).body.data.projects).toHaveLength(0);
    expect((await owner.get('/projects?archived=true')).body.data.projects).toHaveLength(1);
  });
});
