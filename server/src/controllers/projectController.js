import { listProjectActivity } from '../services/activityService.js';
import * as labelService from '../services/labelService.js';
import * as projectService from '../services/projectService.js';
import { objectIdSchema } from '../validators/commonValidators.js';
import {
  addMemberSchema,
  changeRoleSchema,
  createLabelSchema,
  createProjectSchema,
  listProjectActivitySchema,
  listProjectsSchema,
  updateLabelSchema,
  updateProjectSchema,
} from '../validators/projectValidators.js';

const contextOf = ({ project, userId, id }) => ({ project, userId, requestId: id });

export async function createProject(req, res) {
  const input = createProjectSchema.parse(req.body);
  const project = await projectService.createProject(contextOf(req), input);
  res.status(201).json({ success: true, data: { project } });
}

export async function listProjects(req, res) {
  const query = listProjectsSchema.parse(req.query);
  res.json({ success: true, data: await projectService.listProjects(req.userId, query) });
}

export async function getProject(req, res) {
  const project = await projectService.getProjectDetails(req.project, req.userId);
  res.json({ success: true, data: { project } });
}

export async function updateProject(req, res) {
  const changes = updateProjectSchema.parse(req.body);
  const project = await projectService.updateProject(contextOf(req), changes);
  res.json({ success: true, data: { project } });
}

export async function archiveProject(req, res) {
  const project = await projectService.archiveProject(contextOf(req));
  res.json({ success: true, data: { project } });
}

export async function restoreProject(req, res) {
  const project = await projectService.restoreProject(contextOf(req));
  res.json({ success: true, data: { project } });
}

export async function leaveProject(req, res) {
  await projectService.leaveProject(contextOf(req));
  res.json({ success: true, data: null });
}

export async function addLabel(req, res) {
  const input = createLabelSchema.parse(req.body);
  const project = await labelService.addLabel(contextOf(req), input);
  res.status(201).json({ success: true, data: { project } });
}

export async function updateLabel(req, res) {
  const labelId = objectIdSchema.parse(req.params.labelId);
  const input = updateLabelSchema.parse(req.body);
  const project = await labelService.updateLabel(contextOf(req), labelId, input);
  res.json({ success: true, data: { project } });
}

export async function removeLabel(req, res) {
  const labelId = objectIdSchema.parse(req.params.labelId);
  const project = await labelService.removeLabel(contextOf(req), labelId);
  res.json({ success: true, data: { project } });
}

export async function addMember(req, res) {
  const input = addMemberSchema.parse(req.body);
  const project = await projectService.addMember(contextOf(req), input);
  res.status(201).json({ success: true, data: { project } });
}

export async function removeMember(req, res) {
  const memberId = objectIdSchema.parse(req.params.userId);
  const project = await projectService.removeMember(contextOf(req), memberId);
  res.json({ success: true, data: { project } });
}

export async function changeRole(req, res) {
  const memberId = objectIdSchema.parse(req.params.userId);
  const { role } = changeRoleSchema.parse(req.body);
  const project = await projectService.changeRole(contextOf(req), memberId, role);
  res.json({ success: true, data: { project } });
}

export async function listActivity(req, res) {
  const query = listProjectActivitySchema.parse(req.query);
  res.json({ success: true, data: await listProjectActivity(req.project, query) });
}
