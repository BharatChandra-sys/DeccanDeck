import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import mongoose from 'mongoose';
import { Comment } from '../src/models/Comment.js';
import { Invite } from '../src/models/Invite.js';
import { Issue } from '../src/models/Issue.js';
import { Project } from '../src/models/Project.js';
import { User } from '../src/models/User.js';
import { startTestDatabase, stopTestDatabase } from './helpers/testDatabase.js';
import { createTestUser } from './helpers/testUsers.js';

let owner;
let member;
let path;
let issue;
let comment;

// Runs something after a request has passed its access check, but before it starts to save.
function justBeforeSaving(action) {
  const { connection } = mongoose;
  const transaction = connection.transaction.bind(connection);
  vi.spyOn(connection, 'transaction').mockImplementationOnce(async (...args) => {
    expect((await action()).status).toBe(200);
    return transaction(...args);
  });
}

const remove = () => owner.delete(`${path}/members/${member.id}`);
const makeViewer = () => owner.patch(`${path}/members/${member.id}`, { role: 'viewer' });

const WRITES = {
  'reporting an issue': () => member.post(`${path}/issues`, { title: 'Too late' }),
  'editing an issue': () => member.patch(`/issues/${issue.id}`, { version: 0, title: 'Too late' }),
  'moving an issue': () =>
    member.post(`/issues/${issue.id}/transitions`, { version: 0, status: 'TRIAGED' }),
  'writing a comment': () => member.post(`/issues/${issue.id}/comments`, { content: 'Too late' }),
  'editing a comment': () =>
    member.patch(`/issues/${issue.id}/comments/${comment.id}`, { content: 'Too late' }),
  'deleting a comment': () => member.delete(`/issues/${issue.id}/comments/${comment.id}`),
};

async function expectNothingChanged() {
  expect(await Issue.find().lean()).toMatchObject([
    { title: 'Login fails', status: 'REPORTED', version: 0 },
  ]);
  expect(await Comment.find().lean()).toMatchObject([{ content: 'I see it too' }]);
}

beforeAll(startTestDatabase);
afterAll(stopTestDatabase);
afterEach(() => vi.restoreAllMocks());

beforeEach(async () => {
  await Promise.all(
    [User, Project, Issue, Comment, Invite].map((model) => model.deleteMany({})),
  );
  owner = await createTestUser('Owner');
  member = await createTestUser('Member');
  const { project } = (await owner.post('/projects', { name: 'Shop website' })).body.data;
  path = `/projects/${project.id}`;
  await owner.post(`${path}/members`, { email: member.email });
  issue = (await owner.post(`${path}/issues`, { title: 'Login fails' })).body.data.issue;
  comment = (await member.post(`/issues/${issue.id}/comments`, { content: 'I see it too' })).body
    .data.comment;
});

describe('losing access while a request is being handled', () => {
  for (const [name, write] of Object.entries(WRITES)) {
    it(`stops ${name} after being removed`, async () => {
      justBeforeSaving(remove);
      expect((await write()).status).toBe(404);
      await expectNothingChanged();
    });

    it(`stops ${name} after becoming a viewer`, async () => {
      justBeforeSaving(makeViewer);
      expect((await write()).status).toBe(403);
      await expectNothingChanged();
    });
  }

  it('stops an admin of a project who was made a member', async () => {
    await owner.patch(`${path}/members/${member.id}`, { role: 'admin' });
    justBeforeSaving(() => owner.patch(`${path}/members/${member.id}`, { role: 'member' }));
    expect((await member.post(`/issues/${issue.id}/archive`, { version: 0 })).status).toBe(403);
    await expectNothingChanged();
  });

  it('stops writing to a project that was just archived', async () => {
    justBeforeSaving(() => owner.post(`${path}/archive`));
    expect((await WRITES['writing a comment']()).status).toBe(409);
    await expectNothingChanged();
  });

  it('stops a comment on an issue that was just archived', async () => {
    justBeforeSaving(() => owner.post(`/issues/${issue.id}/archive`, { version: 0 }));
    expect((await WRITES['writing a comment']()).status).toBe(409);
    expect(await Comment.countDocuments()).toBe(1);
  });

  it('never accepts a write that starts after a simultaneous removal has finished', async () => {
    const [written, removed] = await Promise.all([WRITES['reporting an issue'](), remove()]);
    expect([201, 404]).toContain(written.status);
    expect([200, 409]).toContain(removed.status);
    expect(await Issue.countDocuments({ title: 'Too late' })).toBe(written.status === 201 ? 1 : 0);
  });

  it('still lets people write at the same moment', async () => {
    const results = await Promise.all(
      Array.from({ length: 12 }, (_, i) =>
        (i % 2 ? owner : member).post(`/issues/${issue.id}/comments`, { content: `Note ${i}` }),
      ),
    );
    expect(results.map(({ status }) => status)).toEqual(Array(12).fill(201));
  });
});

describe('losing a role in an organisation while a request is being handled', () => {
  let organisation;
  let demote;

  beforeEach(async () => {
    organisation = (await owner.post('/organisations', { name: 'Deccan Works' })).body.data
      .organisation;
    const url = `/organisations/${organisation.id}`;
    const { token } = (await owner.post(`${url}/invites`, { role: 'admin' })).body.data;
    await member.post('/invites/accept', { token });
    demote = () => owner.patch(`${url}/people/${member.id}`, { role: 'employee' });
  });

  it('stops an invite from someone who is no longer an admin', async () => {
    justBeforeSaving(demote);
    const res = await member.post(`/organisations/${organisation.id}/invites`, {});
    expect(res.status).toBe(403);
    expect(await Invite.countDocuments()).toBe(0);
  });

  it('stops changes to a project they only managed through the organisation', async () => {
    const input = { name: 'Company site', organisation: organisation.id };
    const { project } = (await owner.post('/projects', input)).body.data;
    justBeforeSaving(demote);
    const res = await member.patch(`/projects/${project.id}`, { name: 'Too late' });
    expect(res.status).toBe(403);
    expect((await Project.findById(project.id)).name).toBe('Company site');
  });
});
