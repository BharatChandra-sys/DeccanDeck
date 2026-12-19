import mongoose from 'mongoose';
import { FINISHED_STATUSES, Issue } from '../models/Issue.js';
import { Project } from '../models/Project.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { paginationResult } from '../utils/pagination.js';
import { recordActivity } from './activityService.js';
import { unassignOpenIssues } from './issueService.js';
import { assertCanManage, givenRole, roleOf } from './permissions.js';
import {
  assertInOrganisation,
  findProjectFor,
  MANAGER_ROLES,
  reserveMembership,
} from './projectAccess.js';

function toSummary(project, userId) {
  return {
    id: project.id,
    name: project.name,
    description: project.description,
    role: roleOf(project, userId),
    organisationId: project.organisation ? String(project.organisation) : null,
    memberCount: project.members.length,
    archivedAt: project.archivedAt,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

// Non-members get the same 404 as a missing project, so its existence stays private.
export async function getProjectForMember(projectId, userId) {
  const project = await findProjectFor(projectId, userId);
  if (!project) throw new AppError(404, 'PROJECT_NOT_FOUND', 'Project not found.');
  return project;
}

// Saves a project change and its activity record together, or not at all.
// The project's own version reveals a change of members. A change in the organisation needs a check.
export async function saveProject(context, action, changes, alsoDo) {
  const { project, userId } = context;
  await mongoose.connection.transaction(async (session) => {
    if (
      project.$locals.manager &&
      !(await reserveMembership(project.organisation, userId, session, MANAGER_ROLES))
    ) {
      throw new AppError(403, 'ROLE_REQUIRED', 'You no longer manage this organisation.');
    }
    await project.save({ session });
    await alsoDo?.(session);
    await recordActivity([{ action, changes }], context, null, session);
  });
}

async function assertCanCreateIn(organisation, userId, session) {
  const roles = ['owner', 'admin', 'employee'];
  if (organisation && !(await reserveMembership(organisation, userId, session, roles))) {
    throw new AppError(
      403,
      'ORGANISATION_ROLE_REQUIRED',
      'You cannot create projects in this organisation.',
    );
  }
}

export async function createProject({ userId, requestId }, input) {
  const project = new Project({ ...input, owner: userId, members: [userId] });
  await saveProject({ project, userId, requestId }, 'PROJECT_CREATED', null, (session) =>
    assertCanCreateIn(project.organisation, userId, session),
  );
  return toSummary(project, userId);
}

async function countOpenIssues(projects) {
  const counts = await Issue.aggregate([
    {
      $match: {
        project: { $in: projects.map((project) => project._id) },
        archivedAt: null,
        status: { $nin: FINISHED_STATUSES },
      },
    },
    { $group: { _id: '$project', count: { $sum: 1 } } },
  ]);
  return new Map(counts.map(({ _id, count }) => [String(_id), count]));
}

export async function listProjects(userId, { page, limit, archived }, scope = { members: userId }) {
  const filter = { ...scope, archivedAt: archived ? { $ne: null } : null };
  const [projects, total] = await Promise.all([
    Project.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Project.countDocuments(filter),
  ]);
  // Only organisation managers may list projects they are not a member of.
  if (!scope.members) for (const project of projects) project.$locals.manager = String(userId);
  const openIssues = await countOpenIssues(projects);
  return {
    projects: projects.map((project) => ({
      ...toSummary(project, userId),
      openIssues: openIssues.get(project.id) ?? 0,
    })),
    pagination: paginationResult({ page, limit }, total),
  };
}

export async function getProjectDetails(project, userId) {
  const users = await User.find({ _id: { $in: project.members } }).sort({ name: 1 });
  const members = users.map((user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    role: givenRole(project, user.id),
  }));
  const labels = project.labels
    .map(({ id, name, color }) => ({ id, name, color }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { ...toSummary(project, userId), members, labels };
}

export async function updateProject(context, input) {
  const { project, userId } = context;
  project.set(input);
  const fields = ['name', 'description'].filter((field) => project.isModified(field));
  if (fields.length > 0) await saveProject(context, 'PROJECT_UPDATED', { fields });
  return toSummary(project, userId);
}

export async function archiveProject(context) {
  const { project, userId } = context;
  project.archivedAt = new Date();
  await saveProject(context, 'PROJECT_ARCHIVED');
  return toSummary(project, userId);
}

export async function restoreProject(context) {
  const { project, userId } = context;
  if (!project.archivedAt) {
    throw new AppError(409, 'PROJECT_NOT_ARCHIVED', 'This project is not archived.');
  }
  project.archivedAt = null;
  await saveProject(context, 'PROJECT_RESTORED');
  return toSummary(project, userId);
}

const LIST_FOR = { admin: 'admins', viewer: 'viewers' };

function setRole(project, memberId, role) {
  project.admins.pull(memberId);
  project.viewers.pull(memberId);
  if (LIST_FOR[role]) project[LIST_FOR[role]].push(memberId);
}

function findMember(project, memberId) {
  const member = project.members.find((id) => id.equals(memberId));
  if (!member) throw new AppError(404, 'MEMBER_NOT_FOUND', 'This user is not a project member.');
  return { member, role: givenRole(project, memberId) };
}

export async function addMember(context, { email, role }) {
  const { project, userId } = context;
  assertCanManage(project, userId, role);
  const user = await User.findOne({ email });
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'No registered user has this email address.');
  }
  if (project.members.some((memberId) => memberId.equals(user.id))) {
    throw new AppError(409, 'ALREADY_MEMBER', 'This user is already a project member.');
  }
  project.members.push(user.id);
  setRole(project, user.id, role);
  await saveProject(context, 'MEMBER_ADDED', { member: user._id, role }, (session) =>
    assertInOrganisation(project.organisation, user._id, session),
  );
  return getProjectDetails(project, userId);
}

export async function changeRole(context, memberId, role) {
  const { project, userId } = context;
  const { member, role: from } = findMember(project, memberId);
  if (from === 'owner') {
    throw new AppError(409, 'OWNER_ROLE_FIXED', "The project owner's role cannot be changed.");
  }
  assertCanManage(project, userId, from, role);
  if (from !== role) {
    setRole(project, memberId, role);
    // A viewer cannot work on issues, so nothing may stay assigned to them.
    await saveProject(context, 'MEMBER_ROLE_CHANGED', { member, from, to: role }, (session) =>
      role === 'viewer' ? unassignOpenIssues(context, memberId, session) : null,
    );
  }
  return getProjectDetails(project, userId);
}

async function takeOut(context, member, action) {
  const { project } = context;
  project.members.pull(member);
  setRole(project, member, null);
  await saveProject(context, action, { member }, (session) =>
    unassignOpenIssues(context, member, session),
  );
}

export async function removeMember(context, memberId) {
  const { project, userId } = context;
  if (project.owner.equals(memberId)) {
    throw new AppError(409, 'OWNER_NOT_REMOVABLE', 'The project owner cannot be removed.');
  }
  const { member, role } = findMember(project, memberId);
  assertCanManage(project, userId, role);
  await takeOut(context, member, 'MEMBER_REMOVED');
  return getProjectDetails(project, userId);
}

export async function leaveProject(context) {
  const { project, userId } = context;
  const { member, role } = findMember(project, userId);
  if (role === 'owner') {
    throw new AppError(409, 'OWNER_NOT_REMOVABLE', 'The owner cannot leave their own project.');
  }
  await takeOut(context, member, 'MEMBER_LEFT');
}
