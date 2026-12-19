import { Link } from 'react-router';
import board from '../../assets/board.png';
import { useTitle } from '../../services/useTitle.js';
import { STEPS } from '../auth/AuthPage.jsx';
import { StatusBadge, STATUSES } from '../issues/issueLabels.jsx';
import { CODE_URL, CONTACT_URL, EnterButtons } from './PublicLayout.jsx';

const FEATURES = [
  ['One list for every problem', 'Bugs your team reports and issues from your GitHub repositories, together.'],
  ['One person responsible', 'Each issue has an owner, a due date, and a severity the team agreed on.'],
  ['A history you can trust', 'Who changed what, and when. Edited comments keep their earlier versions.'],
  ['Your company in one place', 'Invite people with a link. Remove someone once, and they lose every project.'],
  ['The right access for each person', 'An employee can lead one project and only view another. A client sees only their own.'],
  ['Your own server, if you want', 'The code is free under the MIT licence, so a company can run its own copy.'],
];

const RIGHTS = [
  ['See it', 'Ask for a copy of what is stored about you.'],
  ['Correct it', 'Change your name in your account, or ask for another correction.'],
  ['Delete it', 'Ask for your account to be deleted.'],
  ['Know who sees it', 'Only people in your projects and organisations. It is not sold or used for advertising.'],
];

const textLink = 'font-medium text-accent underline';
const wide = 'mx-auto w-full max-w-6xl px-4 sm:px-6';

export function WelcomePage() {
  useTitle('Issue management for small companies');
  return (
    <>
      <section className={`${wide} pt-14 pb-12 sm:pt-20`}>
        <h1 className="max-w-3xl text-display">Every bug gets an owner, and a fix that was checked</h1>
        <p className="mt-5 max-w-2xl text-body text-muted">
          DeccanDeck is for small companies that build software. Collect the problems people find,
          decide who fixes each one, and follow it until someone has checked that it works.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <EnterButtons />
        </div>
        <p className="mt-4 text-small text-muted">
          Invited by your company? Open the link they sent you.
        </p>
        <img
          src={board}
          width="1280"
          height="850"
          alt="The board of a project, with one column for each step from reported to closed"
          className="mt-12 aspect-[1280/690] h-auto w-full rounded-lg border border-line object-cover object-top"
        />
      </section>

      <section className="border-y border-line bg-raised/40">
        <div className={`${wide} grid gap-x-16 gap-y-8 py-14 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]`}>
          <div>
            <h2 className="text-page">How an issue moves</h2>
            <p className="mt-3 text-small text-muted">
              Steps can&apos;t be skipped. Opening an issue again needs a reason, so nothing is called
              fixed until someone has looked.
            </p>
          </div>
          <ol className="space-y-5">
            {Object.keys(STATUSES).map((status) => (
              <li key={status} className="grid gap-x-6 gap-y-1 sm:grid-cols-[8rem_minmax(0,1fr)]">
                <span>
                  <StatusBadge status={status} />
                </span>
                <span className="pt-0.5 text-small">{STEPS[status]}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={`${wide} py-14`}>
        <h2 className="text-page">What your team gets</h2>
        <dl className="mt-8 grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([title, text]) => (
            <div key={title}>
              <dt className="text-card">{title}</dt>
              <dd className="mt-1.5 text-small text-muted">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="border-t border-line">
        <div className={`${wide} grid gap-x-16 gap-y-8 py-14 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]`}>
          <div>
            <h2 className="text-page">Your data and your rights</h2>
            <p className="mt-3 text-small text-muted">
              An account needs your name, your email and a password. The password is stored in a form
              nobody can read. There are no ads and no tracking.
            </p>
            <p className="mt-3 text-small">
              <Link to="/privacy" className={textLink}>
                Read the privacy policy
              </Link>
            </p>
          </div>
          <dl className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
            {RIGHTS.map(([title, text]) => (
              <div key={title}>
                <dt className="text-card">{title}</dt>
                <dd className="mt-1 text-small text-muted">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="border-t border-line bg-raised/40">
        <div className={`${wide} py-14`}>
          <h2 className="text-page">Questions?</h2>
          <p className="mt-3 max-w-2xl text-small text-muted">
            <a href={CONTACT_URL} className={textLink}>
              Contact me through my portfolio
            </a>
            , or look at the{' '}
            <a href={CODE_URL} className={textLink}>
              source code on GitHub
            </a>
            .
          </p>
        </div>
      </section>
    </>
  );
}
