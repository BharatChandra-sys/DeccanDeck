import { formatDate } from '../../services/format.js';
import { ROLES } from '../projects/roles.js';
import { LEVELS, STATUSES } from './issueLabels.jsx';

const person = (value) => value?.name ?? 'a deleted user';
const date = (value) => (value ? formatDate(value) : 'none');
const between =
  (text) =>
  ({ from, to }) =>
    `${text} from ${LEVELS[from]} to ${LEVELS[to]}`;

const FIELD_NAMES = { title: 'title', description: 'details', name: 'name' };
const fieldNames = (fields) => fields.map((field) => FIELD_NAMES[field]).join(' and ');

const labels = (names) => `${names.length === 1 ? 'label' : 'labels'} ${names.join(', ')}`;

const DESCRIBE = {
  ISSUE_CREATED: () => 'reported this issue',
  TITLE_CHANGED: ({ from, to }) => `renamed it from "${from}" to "${to}"`,
  DESCRIPTION_CHANGED: () => 'edited the details',
  SEVERITY_CHANGED: between('changed severity'),
  PRIORITY_CHANGED: between('changed priority'),
  ASSIGNEE_CHANGED: ({ from, to }) =>
    to ? `assigned it to ${person(to)}` : `unassigned ${person(from)}`,
  DUE_DATE_CHANGED: ({ from, to }) => `changed the due date from ${date(from)} to ${date(to)}`,
  STATUS_CHANGED: ({ from, to }) => `moved it from ${STATUSES[from]} to ${STATUSES[to]}`,
  ISSUE_REOPENED: () => 'reopened it',
  ISSUE_ARCHIVED: () => 'archived it',
  ISSUE_RESTORED: () => 'restored it',
  LABELS_CHANGED: ({ added, removed }) =>
    [
      added.length > 0 && `added the ${labels(added)}`,
      removed.length > 0 && `removed the ${labels(removed)}`,
    ]
      .filter(Boolean)
      .join(' and '),
  COMMENT_EDITED: () => 'edited a comment',
  // Older records don't say whose comment it was.
  COMMENT_DELETED: (changes) =>
    changes ? `deleted a comment by ${person(changes.author)}` : 'deleted a comment',
  ISSUE_IMPORTED: ({ repo, number }) => `imported this from ${repo} #${number}`,
  GITHUB_UPDATED: ({ applied, kept }) =>
    [
      applied.length > 0 && `updated the ${fieldNames(applied)}`,
      kept.length > 0 && `has a new ${fieldNames(kept)}, but your edited version was kept`,
    ]
      .filter(Boolean)
      .join(', and '),
  GITHUB_CLOSED: () => 'shows this issue as closed',
  GITHUB_REOPENED: () => 'shows this issue as open again',
  PROJECT_CREATED: () => 'created the project',
  PROJECT_UPDATED: ({ fields }) => `edited the project ${fieldNames(fields)}`,
  PROJECT_ARCHIVED: () => 'archived the project',
  PROJECT_RESTORED: () => 'restored the project',
  PROJECT_LABEL_ADDED: ({ name }) => `created the label ${name}`,
  PROJECT_LABEL_CHANGED: ({ from, to }) =>
    from === to ? `changed the colour of the label ${to}` : `renamed the label ${from} to ${to}`,
  PROJECT_LABEL_REMOVED: ({ name }) => `deleted the label ${name}`,
  MEMBER_ADDED: ({ member, role }) => `added ${person(member)} as ${ROLES[role].toLowerCase()}`,
  MEMBER_REMOVED: ({ member }) => `removed ${person(member)} from the project`,
  MEMBER_LEFT: () => 'left the project',
  PROJECT_OWNER_CHANGED: ({ to }) => `made ${person(to)} the project owner`,
  MEMBER_ROLE_CHANGED: ({ member, from, to }) =>
    `changed ${person(member)} from ${ROLES[from].toLowerCase()} to ${ROLES[to].toLowerCase()}`,
};

export const describeActivity = ({ action, changes }) =>
  DESCRIBE[action]?.(changes) ?? 'made a change';

export const actorName = ({ actor, action }) =>
  actor?.name ?? (action.startsWith('GITHUB_') ? 'GitHub' : 'Someone');
