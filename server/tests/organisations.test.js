import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { Invite } from '../src/models/Invite.js';
import { Membership } from '../src/models/Membership.js';
import { OrganisationLog } from '../src/models/OrganisationLog.js';
import { Project } from '../src/models/Project.js';
import { User } from '../src/models/User.js';
import { startTestDatabase, stopTestDatabase } from './helpers/testDatabase.js';
import { createTestUser } from './helpers/testUsers.js';

let owner;
let admin;
let employee;
let guest;
let outsider;
let organisation;
let path;

const invite = async (person, input = {}) => person.post(`${path}/invites`, input);

async function join(person, role) {
  const { token } = (await invite(owner, { role })).body.data;
  return person.post('/invites/accept', { token });
}

const createProject = async (person, name = 'Shop website') =>
  (await person.post('/projects', { name, organisation: organisation.id })).body.data.project;

const report = async (person, project, input) =>
  (await person.post(`/projects/${project.id}/issues`, { title: 'Login fails', ...input })).body.data
    .issue;

beforeAll(startTestDatabase);
afterAll(stopTestDatabase);

beforeEach(async () => {
  vi.restoreAllMocks();
  await Promise.all(
    [User, Project, Membership, Invite, OrganisationLog].map((model) => model.deleteMany({})),
  );
  [owner, admin, employee, guest, outsider] = await Promise.all(
    ['Owner', 'Admin', 'Employee', 'Guest', 'Outsider'].map(createTestUser),
  );
  organisation = (await owner.post('/organisations', { name: 'Deccan Works' })).body.data.organisation;
  path = `/organisations/${organisation.id}`;
  await join(admin, 'admin');
  await join(employee, 'employee');
  await join(guest, 'guest');
});

describe('inviting people', () => {
  it('lets a link be used by one person only, even at the same moment', async () => {
    const { token } = (await invite(admin, { role: 'employee', title: 'Tester' })).body.data;
    const other = await createTestUser('Another');
    const results = await Promise.all(
      [outsider, other].map((person) => person.post('/invites/accept', { token })),
    );
    expect(results.map(({ status }) => status).sort()).toEqual([201, 404]);
    const joined = results.find(({ status }) => status === 201).body.data.organisation;
    expect(joined).toMatchObject({ name: 'Deccan Works', role: 'employee', title: 'Tester' });
    expect(await Membership.countDocuments()).toBe(5);
  });

  it('shows who the link is for without a login, but not after it is cancelled', async () => {
    const { token, invite: created } = (await invite(admin)).body.data;
    const read = () =>
      request(app).post('/api/invites/read').set('X-Requested-With', 'DeccanDesk').send({ token });
    expect((await read()).body.data.invite).toMatchObject({ organisation: 'Deccan Works' });
    expect((await admin.delete(`${path}/invites/${created.id}`)).status).toBe(200);
    expect((await read()).status).toBe(404);
  });

  it('refuses expired links, and links from someone who was removed', async () => {
    const first = (await invite(owner)).body.data;
    await Invite.updateOne({ _id: first.invite.id }, { expiresAt: new Date(Date.now() - 1000) });
    expect((await outsider.post('/invites/accept', { token: first.token })).status).toBe(404);

    const second = (await invite(admin)).body.data;
    await owner.delete(`${path}/people/${admin.id}`);
    expect((await outsider.post('/invites/accept', { token: second.token })).status).toBe(404);
  });

  it('never stores the token or shows it again', async () => {
    const { token } = (await invite(owner)).body.data;
    const saved = await Invite.find().select('+tokenHash').lean();
    expect(JSON.stringify(saved)).not.toContain(token);
    expect((await owner.get(`${path}/invites`)).text).not.toMatch(/token/i);
  });

  it('does not use up the link if the person is already in', async () => {
    const { token } = (await invite(owner)).body.data;
    expect((await employee.post('/invites/accept', { token })).status).toBe(409);
    expect((await outsider.post('/invites/accept', { token })).status).toBe(201);
  });
});

describe('what each type of person can do', () => {
  it('hides the organisation from outsiders', async () => {
    for (const url of [path, `${path}/projects`, `${path}/invites`, `${path}/history`]) {
      expect((await outsider.get(url)).status).toBe(404);
    }
    expect((await outsider.patch(path, { name: 'Taken' })).status).toBe(404);
    expect((await outsider.delete(`${path}/people/${employee.id}`)).status).toBe(404);
    expect((await outsider.get('/organisations')).body.data.organisations).toEqual([]);
  });

  it('lets only owners and admins manage people', async () => {
    for (const person of [employee, guest]) {
      expect((await invite(person)).status).toBe(403);
      expect((await person.get(`${path}/history`)).status).toBe(403);
      expect((await person.patch(path, { name: 'Taken' })).status).toBe(403);
      const self = `${path}/people/${person.id}`;
      expect((await person.patch(self, { role: 'owner' })).status).toBe(403);
      expect((await person.delete(`${path}/people/${admin.id}`)).status).toBe(403);
    }
  });

  it('lets only the owner decide who is an admin', async () => {
    expect((await invite(admin, { role: 'admin' })).status).toBe(403);
    expect((await admin.patch(`${path}/people/${employee.id}`, { role: 'admin' })).status).toBe(403);
    expect((await admin.patch(`${path}/people/${admin.id}`, { role: 'owner' })).status).toBe(403);
    expect((await admin.delete(`${path}/people/${owner.id}`)).status).toBe(409);
    expect((await admin.patch(`${path}/people/${owner.id}`, { title: 'Nobody' })).status).toBe(403);
    expect((await admin.patch(`${path}/people/${employee.id}`, { role: 'guest' })).status).toBe(200);
    expect((await owner.patch(`${path}/people/${employee.id}`, { role: 'admin' })).status).toBe(200);
  });

  it('shows the list of people to employees but not to guests', async () => {
    expect((await employee.get(path)).body.data.organisation.people).toHaveLength(4);
    expect((await guest.get(path)).body.data.organisation.people).toEqual([]);
  });

  it('keeps exactly one owner when it is handed over', async () => {
    const res = await owner.patch(`${path}/people/${admin.id}`, { role: 'owner' });
    expect(res.body.data.organisation.role).toBe('admin');
    expect(await Membership.countDocuments({ role: 'owner' })).toBe(1);
    expect((await owner.post(`${path}/leave`)).status).toBe(200);
    expect((await admin.post(`${path}/leave`)).status).toBe(409);
  });
});

describe('projects of an organisation', () => {
  it('can be created by employees, but not by guests or outsiders', async () => {
    const input = { name: 'Mobile app', organisation: organisation.id };
    expect((await employee.post('/projects', input)).status).toBe(201);
    expect((await guest.post('/projects', input)).status).toBe(403);
    expect((await outsider.post('/projects', input)).status).toBe(403);
    expect(await Project.countDocuments()).toBe(1);
  });

  it('can be managed by owners and admins, and stay hidden from other employees', async () => {
    const project = await createProject(owner);
    const issue = await report(owner, project);
    const url = `/projects/${project.id}`;

    expect((await admin.get(url)).body.data.project.role).toBe('owner');
    expect((await admin.get(`/issues/${issue.id}`)).status).toBe(200);
    expect((await admin.get(`/dashboard/${project.id}`)).status).toBe(200);
    expect((await admin.get(`${path}/projects`)).body.data.projects).toMatchObject([
      { id: project.id, role: 'owner' },
    ]);
    expect((await employee.get(`${path}/projects`)).body.data.projects).toEqual([]);
    for (const person of [employee, guest, outsider]) {
      expect((await person.get(url)).status).toBe(404);
      expect((await person.get(`/issues/${issue.id}`)).status).toBe(404);
    }

    await owner.patch(`${path}/people/${admin.id}`, { role: 'employee' });
    expect((await admin.get(url)).status).toBe(404);
  });

  it('stay private to their people when they do not belong to an organisation', async () => {
    const { project } = (await employee.post('/projects', { name: 'My own' })).body.data;
    expect((await owner.get(`/projects/${project.id}`)).status).toBe(404);
  });

  it('only accept people from the organisation', async () => {
    const project = await createProject(owner);
    const add = (person, role) =>
      owner.post(`/projects/${project.id}/members`, { email: person.email, role });
    const refused = await add(outsider, 'member');
    expect(refused.status).toBe(409);
    expect(refused.body.error.code).toBe('NOT_IN_ORGANISATION');
    expect((await outsider.get(`/projects/${project.id}`)).status).toBe(404);
    expect((await add(guest, 'viewer')).status).toBe(201);
    expect((await guest.post(`/projects/${project.id}/issues`, { title: 'Not me' })).status).toBe(403);
  });

  it('show the given role of people, even if they are admins of the organisation', async () => {
    const project = await createProject(owner);
    const url = `/projects/${project.id}`;
    await owner.post(`${url}/members`, { email: admin.email, role: 'viewer' });
    const { members } = (await owner.get(url)).body.data.project;
    expect(members.find(({ id }) => id === admin.id).role).toBe('viewer');
  });
});

describe('removing someone', () => {
  it('ends their access everywhere and hands over their projects', async () => {
    const theirs = await createProject(employee, 'Mobile app');
    const shared = await createProject(owner);
    await owner.post(`/projects/${shared.id}/members`, { email: employee.email, role: 'member' });
    const issue = await report(owner, shared, { assignee: employee.id });

    expect((await admin.delete(`${path}/people/${employee.id}`)).status).toBe(200);
    for (const url of [path, `/projects/${theirs.id}`, `/projects/${shared.id}`, `/issues/${issue.id}`]) {
      expect((await employee.get(url)).status).toBe(404);
    }
    expect((await owner.get(`/issues/${issue.id}`)).body.data.issue.assignee).toBeNull();
    const { members } = (await owner.get(`/projects/${theirs.id}`)).body.data.project;
    expect(members).toMatchObject([{ id: owner.id, role: 'owner' }]);

    const { activity } = (await owner.get(`/projects/${theirs.id}/activity`)).body.data;
    expect(activity.map(({ action }) => action)).toContain('PROJECT_OWNER_CHANGED');
    const { history } = (await owner.get(`${path}/history`)).body.data;
    expect(history[0]).toMatchObject({
      action: 'PERSON_REMOVED',
      actor: { name: 'Admin' },
      person: { name: 'Employee' },
      changes: { projects: 2 },
    });
  });

  it('changes nothing if the history cannot be saved', async () => {
    const project = await createProject(employee);
    vi.spyOn(OrganisationLog, 'create').mockRejectedValueOnce(new Error('disk full'));
    expect((await owner.delete(`${path}/people/${employee.id}`)).status).toBe(500);
    expect((await employee.get(`/projects/${project.id}`)).body.data.project.role).toBe('owner');
  });

  it('cannot leave them inside a project they are added to at the same moment', async () => {
    const project = await createProject(owner);
    await Promise.all([
      owner.post(`/projects/${project.id}/members`, { email: employee.email, role: 'member' }),
      admin.delete(`${path}/people/${employee.id}`),
    ]);
    const stillInside = await Project.exists({ _id: project.id, members: employee.id });
    const stillEmployed = await Membership.exists({ user: employee.id });
    expect(Boolean(stillInside) && !stillEmployed).toBe(false);
  });
});
