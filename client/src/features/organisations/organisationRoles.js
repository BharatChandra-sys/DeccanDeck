export const ORGANISATION_ROLES = {
  owner: 'Owner',
  admin: 'Admin',
  employee: 'Employee',
  guest: 'Guest',
};

export const ORGANISATION_ROLE_HELP = {
  owner: 'Everything, including choosing admins. There is one owner.',
  admin: 'Invites and removes people, and manages every project in the organisation.',
  employee: 'Creates projects, and works in the projects they are added to.',
  guest: 'Sees only the projects they are added to. For clients and contractors.',
};

export const canManagePeople = ({ role }) => role === 'owner' || role === 'admin';

// Decides what to show. The server enforces the same rules.
export const givableRoles = ({ role }) =>
  role === 'owner' ? ['admin', 'employee', 'guest'] : ['employee', 'guest'];
