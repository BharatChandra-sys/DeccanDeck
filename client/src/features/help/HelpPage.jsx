import { Link } from 'react-router';
import { cardClass } from '../../components/ui.jsx';
import { useTitle } from '../../services/useTitle.js';
import { useAbout } from '../auth/authQueries.js';
import { LEVELS, StatusBadge, STATUSES } from '../issues/issueLabels.jsx';
import { ORGANISATION_ROLE_HELP, ORGANISATION_ROLES } from '../organisations/organisationRoles.js';
import { CONTACT_URL } from '../public/PublicLayout.jsx';
import { ROLE_HELP, ROLES } from '../projects/roles.js';

const STATUS_HELP = {
  REPORTED: 'Someone found a problem and wrote it down. Any member can triage it.',
  TRIAGED: 'The team agreed it is real. The assignee or an admin starts the work.',
  IN_PROGRESS: 'Someone is fixing it. The assignee or an admin marks it as resolved.',
  RESOLVED: 'The fix is ready to check. The reporter or an admin closes it, or reopens it with a reason.',
  CLOSED: 'The fix was checked. The issue cannot be edited after this.',
};

const LEVEL_HELP = {
  CRITICAL: 'The app is down, or data is being lost.',
  HIGH: 'An important part does not work, and there is no good way around it.',
  MEDIUM: 'Something is wrong, but people can still get their work done.',
  LOW: 'Small things, such as a typo.',
};

const QUESTIONS = [
  [
    'How do I add someone to my project?',
    'They create an account first. Then open Members in your project and add their email. If the project belongs to an organisation, they have to join the organisation first.',
  ],
  [
    'How do I bring my company into DeccanDeck?',
    'Open Organisations and create one. Then create an invite link for each person under Invites and send it to them. When you create a project, choose the organisation it belongs to.',
  ],
  [
    'How do I join an organisation?',
    'Ask its owner or an admin for an invite link. Open the link, or paste it under Organisations, and press Join.',
  ],
  [
    'What happens when someone leaves the company?',
    'An owner or admin removes them on the People page of the organisation. They lose access to all of its projects at once, and their open issues are unassigned.',
  ],
  [
    'What is the difference between severity and priority?',
    'Severity is how badly the problem affects the software. Priority is how soon you want it fixed. A typo on the home page is low severity but may be high priority.',
  ],
  [
    'Why is a button missing?',
    'You only see what your role allows. The roles are explained on this page, and your own role is on the Members page.',
  ],
  [
    'Can I bring in issues from GitHub?',
    'Yes. Owners and admins can open GitHub in a project, search a repository and pick issues to import. Private repositories work once you connect your GitHub account. Later changes on GitHub show up here, but nothing is sent back to GitHub.',
  ],
  [
    'I archived something by mistake. Can I get it back?',
    'Yes. The owner can restore a project from its Settings. An owner or admin can restore an issue from the issue itself. To find it, choose Archived issues in the filters of the issue list.',
  ],
];

const SHORTCUTS = [
  ['/', 'Search. In an issue list it searches that list.'],
  ['Esc', 'Close a dialog or the menu.'],
];

function Section({ title, children }) {
  return (
    <section className={`${cardClass} p-5 sm:p-6`}>
      <h2 className="text-section">{title}</h2>
      {children}
    </section>
  );
}

function Terms({ items }) {
  return (
    <dl className="mt-4 space-y-4 text-small">
      {items.map(([key, term, text]) => (
        <div key={key} className="grid gap-1 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-4">
          <dt className="font-medium">{term}</dt>
          <dd className="text-muted">{text}</dd>
        </div>
      ))}
    </dl>
  );
}

export function HelpPage() {
  const about = useAbout();
  useTitle('Help');
  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-page">Help</h1>
      <Section title="How an issue moves">
        <Terms
          items={Object.keys(STATUSES).map((status) => [
            status,
            <StatusBadge key={status} status={status} />,
            STATUS_HELP[status],
          ])}
        />
      </Section>
      <Section title="What each project role can do">
        <Terms items={Object.entries(ROLES).map(([role, name]) => [role, name, ROLE_HELP[role]])} />
      </Section>
      <Section title="What each organisation role can do">
        <Terms
          items={Object.entries(ORGANISATION_ROLES).map(([role, name]) => [
            role,
            name,
            ORGANISATION_ROLE_HELP[role],
          ])}
        />
      </Section>
      <Section title="Choosing a severity">
        <Terms items={Object.entries(LEVELS).map(([key, name]) => [key, name, LEVEL_HELP[key]])} />
      </Section>
      <Section title="Common questions">
        <div className="mt-2 divide-y divide-line text-small">
          {QUESTIONS.map(([question, answer]) => (
            <details key={question} className="py-1">
              <summary className="min-h-8 py-2 font-medium">{question}</summary>
              <p className="pb-3 text-muted">{answer}</p>
            </details>
          ))}
        </div>
      </Section>
      <Section title="Keyboard shortcuts">
        <Terms
          items={SHORTCUTS.map(([key, text]) => [
            key,
            <kbd key={key} className="rounded-sm border border-edge px-1.5 py-0.5 text-caption">
              {key}
            </kbd>,
            text,
          ])}
        />
      </Section>
      <p className="flex flex-wrap gap-x-5 gap-y-1 text-small text-muted">
        <Link to="/privacy" className="underline">
          Privacy policy
        </Link>
        <Link to="/terms" className="underline">
          Terms and conditions
        </Link>
        <a href={CONTACT_URL} className="underline">
          Contact
        </a>
      </p>
      {about.data && <p className="text-caption text-muted">Version {about.data.version}</p>}
    </div>
  );
}
