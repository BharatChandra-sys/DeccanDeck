import { Link } from 'react-router';
import { useTitle } from '../../services/useTitle.js';
import { CODE_URL, CONTACT_URL } from './PublicLayout.jsx';

const textLink = 'font-medium text-accent underline';

const ContactLink = ({ children }) => (
  <a href={CONTACT_URL} className={textLink}>
    {children}
  </a>
);

function LegalPage({ title, intro, children }) {
  useTitle(title);
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-display">{title}</h1>
      <p className="mt-4 text-small text-muted">In effect since 19 December 2026</p>
      <p className="mt-6">{intro}</p>
      <div className="mt-10 space-y-10">{children}</div>
    </article>
  );
}

function Section({ title, children }) {
  return (
    <section className="space-y-3">
      <h2 className="text-section">{title}</h2>
      {children}
    </section>
  );
}

const List = ({ items }) => (
  <ul className="list-disc space-y-2 pl-5 marker:text-muted">
    {items.map((item) => (
      <li key={item}>{item}</li>
    ))}
  </ul>
);

const COLLECTED = [
  ['Your account', 'Your name and email address, and your password as a hash, which can’t be turned back into the password.', 'To let you log in, and to show your team who did what.'],
  ['What you write', 'Projects, issues, comments and earlier versions of comments, and the organisations you are in.', 'This is the service itself.'],
  ['History', 'Which changes you made, and when.', 'So a team can see what happened to an issue.'],
  ['Notifications', 'What happened to the issues you follow. Deleted after 90 days.', 'To keep you informed.'],
  ['GitHub, only if you connect it', 'Your GitHub ID and user name, and which repositories you allowed. If you register with GitHub, also your name and email address from there.', 'To sign you in and import issues. The app can only read. Your GitHub sign-in token is not kept.'],
  ['Technical records', 'The time, page address and result of each request, with your user ID. Not what you typed. Your network address is held in memory for a short time to limit repeated attempts.', 'To find errors and stop misuse.'],
];

export function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      intro="This page explains what DeccanDeck stores about you, why, who can see it, and what you can ask for. Bharat Chandra Bodapati runs this site and is responsible for the data on it."
    >
      <Section title="What is collected, and why">
        <dl className="divide-y divide-line border-y border-line">
          {COLLECTED.map(([name, what, why]) => (
            <div key={name} className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
              <dt className="font-medium">{name}</dt>
              <dd className="space-y-1">
                <p>{what}</p>
                <p className="text-muted">{why}</p>
              </dd>
            </div>
          ))}
        </dl>
        <p>
          There are no ads, no analytics and no tracking. Your data is not sold. Please don’t put
          passwords, health details, bank details or other sensitive information in issues or
          comments.
        </p>
      </Section>

      <Section title="Cookies and storage in your browser">
        <List
          items={[
            'A login cookie, which ends after one hour or when you log out.',
            'A cookie for GitHub sign-in, only if you use it, which ends within ten minutes.',
            'Your choice of theme and colour, which stays in your browser.',
          ]}
        />
        <p>All of these are needed for the site to work, so there is no cookie banner.</p>
      </Section>

      <Section title="Who can see it">
        <List
          items={[
            'People in the same project see your name, your email address and what you do in that project.',
            'People in the same organisation see your name, email address, role and job title. Guests don’t see this list.',
            'The owner and admins of an organisation can open all of its projects.',
            'I can reach the database, and only look at your content to fix a problem, to answer your request, or if the law requires it.',
          ]}
        />
        <p>
          These companies store or carry the data so that the site can run: MongoDB Atlas (database),
          Render (server) and Vercel (website). GitHub is contacted only for imports and GitHub
          sign-in. Their computers may be outside your country, and they may keep their own technical
          records, such as network addresses.
        </p>
      </Section>

      <Section title="How long it is kept">
        <p>
          Your account and content are kept until they are deleted. Archiving a project or an issue
          does not delete it. I may also have backup copies, which are private. Deleted data disappears
          from them when newer backups replace the old ones.
        </p>
      </Section>

      <Section title="Your rights">
        <List
          items={[
            'Get a copy of the data stored about you.',
            'Have wrong data corrected. You can change your name in your account.',
            'Have your account deleted. Issues and comments in shared projects stay for your team, shown without your name. You can ask for those to be deleted too.',
            'Disconnect GitHub at any time in your account.',
            'Object, or ask a question about how your data is used.',
          ]}
        />
        <p>
          <ContactLink>Contact me</ContactLink> to use any of these. It is free, and I answer within 30
          days. I will ask you to show that the account is yours. If you are not satisfied, you can
          complain to the data protection authority where you live. In India that is the Data
          Protection Board of India.
        </p>
      </Section>

      <Section title="How it is protected">
        <p>
          Connections are encrypted, passwords are hashed, and the server checks your access on every
          request. No system is completely safe. If your data is exposed, I will tell the people
          affected. The{' '}
          <a href={`${CODE_URL}/blob/main/docs/security.md`} className={textLink}>
            security document
          </a>{' '}
          has the details, including the known gaps.
        </p>
      </Section>

      <Section title="Children">
        <p>DeccanDeck is made for work. Please don’t register if you are under 18.</p>
      </Section>

      <Section title="Copies run by other companies">
        <p>
          This policy is for this site only. A company that runs its own copy of DeccanDeck is
          responsible for the data in it.
        </p>
      </Section>

      <Section title="Changes">
        <p>
          If this policy changes, the new version and its date appear here. See also the{' '}
          <Link to="/terms" className={textLink}>
            terms and conditions
          </Link>
          .
        </p>
      </Section>
    </LegalPage>
  );
}

export function TermsPage() {
  return (
    <LegalPage
      title="Terms and conditions"
      intro="These are the rules for using this DeccanDeck site, which is run by Bharat Chandra Bodapati. By creating an account you agree to them."
    >
      <Section title="What this site is">
        <p>
          DeccanDeck is free to use, and this site is a demonstration. It runs on free servers, so it
          can be slow, stop for a while, or end. Don’t make it the only place where you keep something
          important.
        </p>
      </Section>
      <Section title="Your account">
        <List
          items={[
            'You must be at least 18 years old.',
            'Use your own name and an email address that belongs to you.',
            'Keep your password to yourself. You are responsible for what is done with your account.',
            'An invite link is for one person. Send it only to the person you want to invite.',
          ]}
        />
      </Section>
      <Section title="What you may not do">
        <List
          items={[
            'Post anything illegal, harmful or abusive, or anything you have no right to share.',
            'Try to open projects or accounts that are not yours.',
            'Overload the site, or use it to send spam or harmful software.',
            'Import from a GitHub repository without permission to share its issues with your project.',
          ]}
        />
        <p>
          If you find a security problem, please <ContactLink>tell me</ContactLink> before you tell
          others.
        </p>
      </Section>
      <Section title="Your content">
        <p>
          What you write stays yours. You allow the site to store it and show it to the people in your
          projects, because it can’t work otherwise. Project and organisation owners decide who has
          access, and can archive projects or remove people.
        </p>
      </Section>
      <Section title="Closing an account">
        <p>
          You can stop at any time and <ContactLink>ask for your account to be deleted</ContactLink>. I
          may block or delete an account that breaks these rules.
        </p>
      </Section>
      <Section title="No guarantee">
        <p>
          The site is provided as it is, without a guarantee that it is free of errors or always
          available. As far as the law allows, I am not responsible for losses that come from using it,
          such as lost data or lost work.
        </p>
      </Section>
      <Section title="The code">
        <p>
          The{' '}
          <a href={CODE_URL} className={textLink}>
            source code
          </a>{' '}
          has its own terms, the MIT licence. These terms are only about this site.
        </p>
      </Section>
      <Section title="Law and changes">
        <p>
          The law of India applies, without taking away rights that the law of your own country gives
          you. If these terms change, the new version and its date appear here. How your data is used
          is in the{' '}
          <Link to="/privacy" className={textLink}>
            privacy policy
          </Link>
          .
        </p>
      </Section>
    </LegalPage>
  );
}
