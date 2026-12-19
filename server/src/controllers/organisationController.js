import * as inviteService from '../services/inviteService.js';
import * as organisationService from '../services/organisationService.js';
import { objectIdSchema } from '../validators/commonValidators.js';
import {
  changePersonSchema,
  createInviteSchema,
  inviteTokenSchema,
  listHistorySchema,
  organisationSchema,
} from '../validators/organisationValidators.js';
import { listProjectsSchema } from '../validators/projectValidators.js';

const contextOf = ({ organisation, membership, userId, id }) => ({
  organisation,
  membership,
  userId,
  requestId: id,
});

export async function listOrganisations(req, res) {
  const organisations = await organisationService.listOrganisations(req.userId);
  res.json({ success: true, data: { organisations } });
}

export async function createOrganisation(req, res) {
  const input = organisationSchema.parse(req.body);
  const organisation = await organisationService.createOrganisation(contextOf(req), input);
  res.status(201).json({ success: true, data: { organisation } });
}

export async function getOrganisation(req, res) {
  const organisation = await organisationService.getOrganisation(contextOf(req));
  res.json({ success: true, data: { organisation } });
}

export async function renameOrganisation(req, res) {
  const input = organisationSchema.parse(req.body);
  const organisation = await organisationService.renameOrganisation(contextOf(req), input);
  res.json({ success: true, data: { organisation } });
}

export async function listProjects(req, res) {
  const query = listProjectsSchema.parse(req.query);
  const result = await organisationService.listOrganisationProjects(contextOf(req), query);
  res.json({ success: true, data: result });
}

export async function changePerson(req, res) {
  const personId = objectIdSchema.parse(req.params.userId);
  const input = changePersonSchema.parse(req.body);
  const organisation = await organisationService.changePerson(contextOf(req), personId, input);
  res.json({ success: true, data: { organisation } });
}

export async function removePerson(req, res) {
  const personId = objectIdSchema.parse(req.params.userId);
  await organisationService.removePerson(contextOf(req), personId);
  res.json({ success: true, data: null });
}

export async function leaveOrganisation(req, res) {
  await organisationService.removePerson(contextOf(req), req.userId);
  res.json({ success: true, data: null });
}

export async function listHistory(req, res) {
  const query = listHistorySchema.parse(req.query);
  res.json({ success: true, data: await organisationService.listHistory(contextOf(req), query) });
}

export async function createInvite(req, res) {
  const input = createInviteSchema.parse(req.body);
  const data = await inviteService.createInvite(contextOf(req), input);
  res.status(201).json({ success: true, data });
}

export async function listInvites(req, res) {
  const invites = await inviteService.listInvites(contextOf(req));
  res.json({ success: true, data: { invites } });
}

export async function cancelInvite(req, res) {
  const inviteId = objectIdSchema.parse(req.params.inviteId);
  await inviteService.cancelInvite(contextOf(req), inviteId);
  res.json({ success: true, data: null });
}

export async function readInvite(req, res) {
  const { token } = inviteTokenSchema.parse(req.body);
  res.json({ success: true, data: { invite: await inviteService.readInvite(token) } });
}

export async function acceptInvite(req, res) {
  const { token } = inviteTokenSchema.parse(req.body);
  const organisation = await inviteService.acceptInvite(contextOf(req), token);
  res.status(201).json({ success: true, data: { organisation } });
}
