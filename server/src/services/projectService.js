import mongoose from 'mongoose';
import { Project } from '../models/Project.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { paginationResult } from '../utils/pagination.js';
import { unassignOpenIssues } from './issueService.js';

const roleOf = (project, userId) => (project.owner.equals(userId) ? 'owner' : 'member');

function toSummary(project, userId) {
  return {
    id: project.id,
    name: project.name,
    description: project.description,
    role: roleOf(project, userId),
    memberCount: project.members.length,
    archivedAt: project.archivedAt,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

// Non-members get the same 404 as a missing project, so its existence stays private.
export async function getProjectForMember(projectId, userId) {
  const project = await Project.findOne({ _id: projectId, members: userId });
  if (!project) throw new AppError(404, 'PROJECT_NOT_FOUND', 'Project not found.');
  return project;
}

export async function createProject(userId, { name, description }) {
  const project = await Project.create({ name, description, owner: userId, members: [userId] });
  return toSummary(project, userId);
}

export async function listProjects(userId, { page, limit, archived }) {
  const filter = { members: userId, archivedAt: archived ? { $ne: null } : null };
  const [projects, total] = await Promise.all([
    Project.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Project.countDocuments(filter),
  ]);
  return {
    projects: projects.map((project) => toSummary(project, userId)),
    pagination: paginationResult({ page, limit }, total),
  };
}

export async function getProjectDetails(project, userId) {
  const users = await User.find({ _id: { $in: project.members } }).sort({ name: 1 });
  const members = users.map((user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    role: roleOf(project, user.id),
  }));
  return { ...toSummary(project, userId), members };
}

export async function updateProject(project, userId, { name, description }) {
  if (name !== undefined) project.name = name;
  if (description !== undefined) project.description = description;
  await project.save();
  return toSummary(project, userId);
}

export async function archiveProject(project, userId) {
  project.archivedAt = new Date();
  await project.save();
  return toSummary(project, userId);
}

export async function addMember(project, userId, { email }) {
  const user = await User.findOne({ email });
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'No registered user has this email address.');
  }
  if (project.members.some((memberId) => memberId.equals(user.id))) {
    throw new AppError(409, 'ALREADY_MEMBER', 'This user is already a project member.');
  }
  project.members.push(user.id);
  await project.save();
  return getProjectDetails(project, userId);
}

export async function removeMember(project, userId, memberId, requestId) {
  if (project.owner.equals(memberId)) {
    throw new AppError(409, 'OWNER_NOT_REMOVABLE', 'The project owner cannot be removed.');
  }
  if (!project.members.some((id) => id.equals(memberId))) {
    throw new AppError(404, 'MEMBER_NOT_FOUND', 'This user is not a project member.');
  }
  await mongoose.connection.transaction(async (session) => {
    project.members.pull(memberId);
    await project.save({ session });
    await unassignOpenIssues({ project, userId, requestId }, memberId, session);
  });
  return getProjectDetails(project, userId);
}
