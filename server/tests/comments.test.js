import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { Comment } from '../src/models/Comment.js';
import { Issue } from '../src/models/Issue.js';
import { Project } from '../src/models/Project.js';
import { User } from '../src/models/User.js';
import { startTestDatabase, stopTestDatabase } from './helpers/testDatabase.js';
import { createTestUser } from './helpers/testUsers.js';

let owner;
let member;
let outsider;
let projectId;
let archivedProjectId;
let issueId;
let archivedIssueId;

beforeAll(startTestDatabase);

afterAll(stopTestDatabase);

beforeEach(async () => {
  await Promise.all([User, Project, Issue, Comment].map((model) => model.deleteMany({})));

  owner = await createTestUser('Owner');
  member = await createTestUser('Member');
  outsider = await createTestUser('Outsider');

  const project = await owner.post('/projects', { name: 'Active Project' });
  projectId = project.body.data.project.id;
  await owner.post(`/projects/${projectId}/members`, { email: member.email });

  const archivedProject = await owner.post('/projects', { name: 'Archived Project' });
  archivedProjectId = archivedProject.body.data.project.id;
  await owner.post(`/projects/${archivedProjectId}/archive`);

  const issue = await owner.post(`/projects/${projectId}/issues`, { title: 'Test issue' });
  issueId = issue.body.data.issue.id;

  const archivedIssue = await owner.post(`/projects/${projectId}/issues`, { title: 'Archived issue' });
  archivedIssueId = archivedIssue.body.data.issue.id;
  await owner.post(`/issues/${archivedIssueId}/archive`, { version: 0 });
});

describe('creating comments', () => {
  it('creates a comment with the author from the token', async () => {
    const res = await member.post(`/issues/${issueId}/comments`, { content: 'Looks good to me' });
    expect(res.status).toBe(201);
    expect(res.body.data.comment).toMatchObject({
      content: 'Looks good to me',
      author: { id: member.id, name: 'Member' },
    });
    expect(res.body.data.comment.id).toMatch(/^[a-f\d]{24}$/i);
    expect(res.body.data.comment.createdAt).toMatch(/^\d{4}-/);
  });

  it('trims whitespace from content', async () => {
    const res = await owner.post(`/issues/${issueId}/comments`, { content: '  trimmed  ' });
    expect(res.status).toBe(201);
    expect(res.body.data.comment.content).toBe('trimmed');
  });

  it.each([
    ['empty content', { content: '' }],
    ['whitespace only', { content: '   ' }],
    ['content over 2000 characters', { content: 'x'.repeat(2001) }],
    ['missing content', {}],
    ['unknown field', { content: 'Valid', priority: 'HIGH' }],
    ['author in body', { content: 'Valid', author: '507f1f77bcf86cd799439011' }],
  ])('rejects %s', async (_, body) => {
    const res = await owner.post(`/issues/${issueId}/comments`, body);
    expect(res.status).toBe(400);
    expect(await Comment.countDocuments()).toBe(0);
  });

  it('refuses comments on issues in an archived project', async () => {
    const archivedProjectIssue = await owner.post(`/projects/${archivedProjectId}/issues`, {
      title: 'Issue in archived project',
    });
    expect(archivedProjectIssue.status).toBe(409);

    const existingIssue = await Issue.create({
      project: archivedProjectId,
      reporter: owner.id,
      title: 'Old issue',
      severity: 'MEDIUM',
      priority: 'MEDIUM',
    });

    const res = await owner.post(`/issues/${existingIssue.id}/comments`, { content: 'Too late' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('PROJECT_ARCHIVED');
  });

  it('refuses comments on an archived issue', async () => {
    const res = await owner.post(`/issues/${archivedIssueId}/comments`, { content: 'Too late' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ISSUE_ARCHIVED');
  });

  it('allows comments on a closed issue', async () => {
    await owner.post(`/issues/${issueId}/transitions`, { version: 0, status: 'TRIAGED' });
    await owner.post(`/issues/${issueId}/transitions`, { version: 1, status: 'IN_PROGRESS' });
    await owner.post(`/issues/${issueId}/transitions`, { version: 2, status: 'RESOLVED' });
    const closed = await owner.post(`/issues/${issueId}/transitions`, { version: 3, status: 'CLOSED' });
    expect(closed.status).toBe(200);

    const res = await member.post(`/issues/${issueId}/comments`, { content: 'Still works' });
    expect(res.status).toBe(201);
  });
});

describe('access control', () => {
  it('requires authentication', async () => {
    const res = await request(app).get(`/api/issues/${issueId}/comments`);
    expect(res.status).toBe(401);
  });

  it('hides comments from people outside the project', async () => {
    await owner.post(`/issues/${issueId}/comments`, { content: 'Secret' });

    const readRes = await outsider.get(`/issues/${issueId}/comments`);
    expect(readRes.status).toBe(404);

    const writeRes = await outsider.post(`/issues/${issueId}/comments`, { content: 'Intruder' });
    expect(writeRes.status).toBe(404);

    expect(await Comment.countDocuments()).toBe(1);
  });

  it('answers the same way for a hidden issue and a missing one', async () => {
    const hidden = await outsider.get(`/issues/${issueId}/comments`);
    const missing = await outsider.get('/issues/507f1f77bcf86cd799439011/comments');
    expect(hidden.body.error.message).toBe(missing.body.error.message);
  });
});

describe('listing comments', () => {
  beforeEach(async () => {
    await owner.post(`/issues/${issueId}/comments`, { content: 'First comment' });
    await new Promise((resolve) => setTimeout(resolve, 10));
    await member.post(`/issues/${issueId}/comments`, { content: 'Second comment' });
    await new Promise((resolve) => setTimeout(resolve, 10));
    await owner.post(`/issues/${issueId}/comments`, { content: 'Third comment' });
  });

  it('returns comments oldest first', async () => {
    const res = await member.get(`/issues/${issueId}/comments`);
    expect(res.status).toBe(200);
    expect(res.body.data.comments.map((c) => c.content)).toEqual([
      'First comment',
      'Second comment',
      'Third comment',
    ]);
  });

  it('includes author information', async () => {
    const res = await owner.get(`/issues/${issueId}/comments`);
    expect(res.body.data.comments[0].author).toEqual({ id: owner.id, name: 'Owner' });
    expect(res.body.data.comments[1].author).toEqual({ id: member.id, name: 'Member' });
  });

  it('supports pagination', async () => {
    const page1 = await owner.get(`/issues/${issueId}/comments?page=1&limit=2`);
    expect(page1.body.data.comments).toHaveLength(2);
    expect(page1.body.data.pagination).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });

    const page2 = await owner.get(`/issues/${issueId}/comments?page=2&limit=2`);
    expect(page2.body.data.comments).toHaveLength(1);
    expect(page2.body.data.comments[0].content).toBe('Third comment');
  });

  it('allows reading archived issue comments', async () => {
    const freshIssue = await owner.post(`/projects/${projectId}/issues`, { title: 'To be archived' });
    const freshIssueId = freshIssue.body.data.issue.id;

    await owner.post(`/issues/${freshIssueId}/comments`, { content: 'Before archive' });
    await owner.post(`/issues/${freshIssueId}/archive`, { version: 0 });

    const res = await member.get(`/issues/${freshIssueId}/comments`);
    expect(res.status).toBe(200);
    expect(res.body.data.comments).toHaveLength(1);
  });

  it('shows only comments for the requested issue', async () => {
    const anotherIssue = await owner.post(`/projects/${projectId}/issues`, { title: 'Another' });
    const anotherIssueId = anotherIssue.body.data.issue.id;
    await owner.post(`/issues/${anotherIssueId}/comments`, { content: 'Different issue' });

    const res = await owner.get(`/issues/${issueId}/comments`);
    expect(res.body.data.comments).toHaveLength(3);
    expect(res.body.data.comments.every((c) => c.content !== 'Different issue')).toBe(true);
  });

  it('returns an empty list when there are no comments', async () => {
    const freshIssue = await owner.post(`/projects/${projectId}/issues`, { title: 'No comments' });
    const res = await owner.get(`/issues/${freshIssue.body.data.issue.id}/comments`);
    expect(res.status).toBe(200);
    expect(res.body.data.comments).toEqual([]);
    expect(res.body.data.pagination.total).toBe(0);
  });
});
