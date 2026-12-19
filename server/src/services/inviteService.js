import { createHash, randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { Invite } from '../models/Invite.js';
import { Membership } from '../models/Membership.js';
import { Organisation } from '../models/Organisation.js';
import { AppError } from '../utils/AppError.js';
import { asManager, assertCanGive, recordForOrganisation, toSummary } from './organisationService.js';

const LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

const hashOf = (token) => createHash('sha256').update(token).digest('hex');
const inTransaction = (work) => mongoose.connection.transaction(work);

const toPublicInvite = ({ id, role, title, createdBy, createdAt, expiresAt }) => ({
  id,
  role,
  title,
  createdBy: createdBy?.name ?? null,
  createdAt,
  expiresAt,
});

export async function createInvite(context, { role, title }) {
  const { organisation, userId } = context;
  assertCanGive(context, role);
  const token = randomBytes(32).toString('base64url');
  const invite = await asManager(context, async (session) => {
    const fields = {
      organisation: organisation._id,
      role,
      title,
      createdBy: userId,
      tokenHash: hashOf(token),
      expiresAt: new Date(Date.now() + LIFETIME_MS),
    };
    const [created] = await Invite.create([fields], { session });
    await recordForOrganisation(context, { action: 'INVITE_CREATED', changes: { role } }, session);
    return created;
  });
  // The only time the token is ever shown.
  return { invite: toPublicInvite(await invite.populate('createdBy', 'name')), token };
}

export async function listInvites({ organisation }) {
  const invites = await Invite.find({
    organisation: organisation._id,
    expiresAt: { $gt: new Date() },
  })
    .sort({ createdAt: -1 })
    .populate('createdBy', 'name');
  return invites.map(toPublicInvite);
}

export async function cancelInvite(context, inviteId) {
  await asManager(context, async (session) => {
    const invite = await Invite.findOne({
      _id: inviteId,
      organisation: context.organisation._id,
    }).session(session);
    if (!invite) throw new AppError(404, 'INVITE_NOT_FOUND', 'This invite no longer exists.');
    assertCanGive(context, invite.role);
    await invite.deleteOne({ session });
    const entry = { action: 'INVITE_CANCELLED', changes: { role: invite.role } };
    await recordForOrganisation(context, entry, session);
  });
}

const stillValid = (token) => ({ tokenHash: hashOf(token), expiresAt: { $gt: new Date() } });

const notValid = () =>
  new AppError(
    404,
    'INVITE_NOT_VALID',
    'This invite link has been used, cancelled or has expired. Ask for a new one.',
  );

export async function readInvite(token) {
  const invite = await Invite.findOne(stillValid(token)).populate('organisation', 'name');
  if (!invite?.organisation) throw notValid();
  return { organisation: invite.organisation.name, role: invite.role, title: invite.title };
}

// The invite is deleted in the same transaction, so a link can only let one person in.
export async function acceptInvite({ userId, requestId }, token) {
  return inTransaction(async (session) => {
    const invite = await Invite.findOneAndDelete(stillValid(token), { session });
    const organisation =
      invite && (await Organisation.findById(invite.organisation).session(session));
    if (!organisation) throw notValid();
    const person = { organisation: organisation._id, user: userId };
    if (await Membership.exists(person).session(session)) {
      throw new AppError(409, 'ALREADY_IN_ORGANISATION', 'You are already in this organisation.');
    }
    const { role, title } = invite;
    await Membership.create([{ ...person, role, title }], { session });
    await recordForOrganisation(
      { organisation, userId, requestId },
      { action: 'PERSON_JOINED', person: userId, changes: { role } },
      session,
    );
    return toSummary({ organisation, role, title });
  });
}
