import mongoose from 'mongoose';
import { Invite } from '../models/Invite.js';
import { Membership } from '../models/Membership.js';
import { Organisation } from '../models/Organisation.js';
import { OrganisationLog } from '../models/OrganisationLog.js';
import { Project } from '../models/Project.js';
import { AppError } from '../utils/AppError.js';
import { paginationResult } from '../utils/pagination.js';
import { recordActivity } from './activityService.js';
import { unassignOpenIssues } from './issueService.js';
import { MANAGER_ROLES, reserveMembership } from './projectAccess.js';
import { listProjects } from './projectService.js';

const isManager = ({ role }) => MANAGER_ROLES.includes(role);
const inTransaction = (work) => mongoose.connection.transaction(work);

// The person's role may have been taken away since the request was checked.
export const asManager = ({ organisation, userId, membership }, work) =>
  inTransaction(async (session) => {
    if (!(await reserveMembership(organisation._id, userId, session, [membership.role]))) {
      throw new AppError(
        403,
        'ORGANISATION_ROLE_REQUIRED',
        'Your role in this organisation no longer allows this.',
      );
    }
    return work(session);
  });

const toPerson = (user) => (user ? { id: String(user._id), name: user.name } : null);

export const toSummary = ({ organisation, role, title }) => ({
  id: String(organisation._id),
  name: organisation.name,
  role,
  title,
});

export const recordForOrganisation = ({ organisation, userId, requestId }, entry, session) =>
  OrganisationLog.create(
    [{ ...entry, organisation: organisation._id, actor: userId, requestId }],
    { session },
  );

// Outsiders get the same answer as for an organisation that does not exist.
export async function getMembership(organisationId, userId) {
  const membership = await Membership.findOne({
    organisation: organisationId,
    user: userId,
  }).populate('organisation');
  if (!membership?.organisation) {
    throw new AppError(404, 'ORGANISATION_NOT_FOUND', 'Organisation not found.');
  }
  return membership;
}

// Only the owner decides who is an admin.
export function assertCanGive({ membership }, ...roles) {
  if (roles.some((role) => MANAGER_ROLES.includes(role)) && membership.role !== 'owner') {
    throw new AppError(
      403,
      'ORGANISATION_ROLE_REQUIRED',
      'Only the organisation owner can add, change or remove admins.',
    );
  }
}

export async function listOrganisations(userId) {
  const memberships = await Membership.find({ user: userId }).populate('organisation');
  return memberships
    .filter(({ organisation }) => organisation)
    .map(toSummary)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function createOrganisation({ userId, requestId }, { name }) {
  return inTransaction(async (session) => {
    const [organisation] = await Organisation.create([{ name }], { session });
    const person = { organisation: organisation._id, user: userId, role: 'owner' };
    await Membership.create([person], { session });
    await recordForOrganisation(
      { organisation, userId, requestId },
      { action: 'ORGANISATION_CREATED' },
      session,
    );
    return toSummary({ organisation, role: 'owner', title: '' });
  });
}

export async function getOrganisation({ organisation, membership }) {
  const summary = toSummary({ organisation, role: membership.role, title: membership.title });
  // Guests are often clients, who should not see everyone in the company.
  if (membership.role === 'guest') return { ...summary, people: [] };
  const memberships = await Membership.find({ organisation: organisation._id }).populate(
    'user',
    'name email',
  );
  const people = memberships
    .filter(({ user }) => user)
    .map(({ user, role, title, createdAt }) => ({
      ...toPerson(user),
      email: user.email,
      role,
      title,
      joinedAt: createdAt,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { ...summary, people };
}

export async function renameOrganisation(context, { name }) {
  const { organisation } = context;
  const from = organisation.name;
  if (from !== name) {
    await asManager(context, async (session) => {
      organisation.name = name;
      await organisation.save({ session });
      const entry = { action: 'ORGANISATION_RENAMED', changes: { from, to: name } };
      await recordForOrganisation(context, entry, session);
    });
  }
  return getOrganisation(context);
}

export const listOrganisationProjects = ({ organisation, membership, userId }, query) =>
  listProjects(userId, query, {
    organisation: organisation._id,
    ...(!isManager(membership) && { members: userId }),
  });

async function findPerson(organisation, personId, session) {
  const person = await Membership.findOne({
    organisation: organisation._id,
    user: personId,
  }).session(session);
  if (!person) {
    throw new AppError(404, 'PERSON_NOT_FOUND', 'This person is not in the organisation.');
  }
  return person;
}

const deleteInvitesBy = (organisation, personId, session) =>
  Invite.deleteMany({ organisation: organisation._id, createdBy: personId }, { session });

async function changePersonRole(context, person, role, session) {
  const { organisation, userId } = context;
  const from = person.role;
  if (from === 'owner') {
    throw new AppError(409, 'OWNER_ROLE_FIXED', 'Make someone else the owner first.');
  }
  assertCanGive(context, from, role);
  if (role === 'owner') {
    // There is always exactly one owner, so the old one becomes an admin.
    const current = await findPerson(organisation, userId, session);
    if (current.role !== 'owner') assertCanGive({ membership: current }, role);
    current.role = 'admin';
    await current.save({ session });
  }
  person.role = role;
  if (!isManager(person)) await deleteInvitesBy(organisation, person.user, session);
  await recordForOrganisation(
    context,
    { action: 'PERSON_ROLE_CHANGED', person: person.user, changes: { from, to: role } },
    session,
  );
}

export async function changePerson(context, personId, { role, title }) {
  const { organisation, userId } = context;
  await asManager(context, async (session) => {
    const person = await findPerson(organisation, personId, session);
    if (!person.user.equals(userId)) assertCanGive(context, person.role);
    if (role && role !== person.role) await changePersonRole(context, person, role, session);
    if (title !== undefined) person.title = title;
    await person.save({ session });
  });
  const membership = await getMembership(organisation._id, userId);
  return getOrganisation({ ...context, membership });
}

// The organisation's owner takes over projects whose owner is leaving.
async function takeOutOfProjects(context, personId, action, session) {
  const { organisation, userId, requestId } = context;
  const { user: successor } = await Membership.findOne({
    organisation: organisation._id,
    role: 'owner',
  }).session(session);
  const projects = await Project.find({
    organisation: organisation._id,
    members: personId,
  }).session(session);
  for (const project of projects) {
    const projectContext = { project, userId, requestId };
    const entries = [{ action, changes: { member: personId } }];
    if (project.owner.equals(personId)) {
      project.owner = successor;
      project.members.addToSet(successor);
      for (const list of ['admins', 'viewers']) project[list].pull(successor);
      entries.push({ action: 'PROJECT_OWNER_CHANGED', changes: { to: successor } });
    }
    for (const list of ['members', 'admins', 'viewers']) project[list].pull(personId);
    await project.save({ session });
    await unassignOpenIssues(projectContext, personId, session);
    await recordActivity(entries, projectContext, null, session);
  }
  return projects.length;
}

export async function removePerson(context, personId) {
  const { organisation, userId } = context;
  const isLeaving = String(personId) === String(userId);
  await asManager(context, async (session) => {
    const person = await findPerson(organisation, personId, session);
    if (person.role === 'owner') {
      throw new AppError(409, 'OWNER_NOT_REMOVABLE', 'Make someone else the owner first.');
    }
    if (!isLeaving) assertCanGive(context, person.role);
    await person.deleteOne({ session });
    await deleteInvitesBy(organisation, person.user, session);
    const projects = await takeOutOfProjects(
      context,
      person.user,
      isLeaving ? 'MEMBER_LEFT' : 'MEMBER_REMOVED',
      session,
    );
    await recordForOrganisation(
      context,
      {
        action: isLeaving ? 'PERSON_LEFT' : 'PERSON_REMOVED',
        person: person.user,
        changes: { projects },
      },
      session,
    );
  });
}

export async function listHistory({ organisation }, query) {
  const filter = { organisation: organisation._id };
  const [logs, total] = await Promise.all([
    OrganisationLog.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .populate('actor person', 'name')
      .lean(),
    OrganisationLog.countDocuments(filter),
  ]);
  return {
    history: logs.map((log) => ({
      id: String(log._id),
      action: log.action,
      actor: toPerson(log.actor),
      person: toPerson(log.person),
      changes: log.changes,
      createdAt: log.createdAt,
    })),
    pagination: paginationResult(query, total),
  };
}
