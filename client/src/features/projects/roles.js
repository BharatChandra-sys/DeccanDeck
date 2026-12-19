export const ROLES = { owner: 'Owner', admin: 'Admin', member: 'Member', viewer: 'Viewer' };

export const ROLE_HELP = {
  owner: 'Everything, including choosing admins, and archiving or restoring the project.',
  admin: 'Edits the project, manages members, viewers and labels, imports from GitHub, and can move or archive any issue.',
  member: 'Reports, edits, assigns and comments on issues, and works on the ones assigned to them.',
  viewer: 'Reads everything but changes nothing.',
};

const RANK = { viewer: 0, member: 1, admin: 2, owner: 3 };

// Decides what to show. The server enforces the same rules.
export const canActAs = (project, minimum) =>
  !project.archivedAt && RANK[project.role] >= RANK[minimum];

export const assignableMembers = (project) =>
  project.members.filter((member) => member.role !== 'viewer');
