import * as projectService from '../services/projectService.js';
import { objectIdSchema } from '../validators/commonValidators.js';
import {
  addMemberSchema,
  createProjectSchema,
  listProjectsSchema,
  updateProjectSchema,
} from '../validators/projectValidators.js';

export async function createProject(req, res) {
  const input = createProjectSchema.parse(req.body);
  const project = await projectService.createProject(req.userId, input);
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
  const project = await projectService.updateProject(req.project, req.userId, changes);
  res.json({ success: true, data: { project } });
}

export async function archiveProject(req, res) {
  const project = await projectService.archiveProject(req.project, req.userId);
  res.json({ success: true, data: { project } });
}

export async function addMember(req, res) {
  const input = addMemberSchema.parse(req.body);
  const project = await projectService.addMember(req.project, req.userId, input);
  res.status(201).json({ success: true, data: { project } });
}

export async function removeMember(req, res) {
  const memberId = objectIdSchema.parse(req.params.userId);
  const project = await projectService.removeMember(
    req.project,
    req.userId,
    memberId,
    req.id,
  );
  res.json({ success: true, data: { project } });
}
