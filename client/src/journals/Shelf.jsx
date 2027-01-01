import { useState } from 'react';
import { api } from '../accounts/api.js';
import JournalCover from './JournalCover.jsx';
import JournalForm from './JournalForm.jsx';
import { Bar, Title, Waiting } from './Parts.jsx';
import { useLoad } from './useLoad.js';
import { go } from './useRoute.js';

const pages = (count) => `${count} ${count === 1 ? 'page' : 'pages'}`;
const Covers = ({ journals }) => (
  <ul className="shelf">
    {journals.map((journal) => (
      <li key={journal.id}>
        <a href={`#/journal/${journal.id}`}>
          <JournalCover journal={journal} />
          <small>{pages(journal.pageCount)}</small>
        </a>
      </li>
    ))}
  </ul>
);

export default function Shelf({ account, today }) {
  const { data, problem, reload } = useLoad('/journals');
  const [making, setMaking] = useState(false);
  if (!data) return <Waiting account={account} problem={problem} onRetry={reload} />;

  const { journals } = data;
  const first = journals.length === 0;
  const archived = journals.filter((journal) => journal.isArchived);
  if (first || making) {
    return (
      <>
        <Bar account={account} at="journals" />
        <main className="screen">
          <Title key="form">{first ? 'Start your first journal' : 'A new journal'}</Title>
          <JournalForm
            action="Create journal"
            journal={{ name: '', year: Number(today.slice(0, 4)), cover: 'bouquet', theme: 'bouquet' }}
            onSend={async (details) => go(`/journal/${(await api('POST', '/journals', details)).journal.id}`)}
          />
          {!first && <button type="button" className="link" onClick={() => setMaking(false)}>Back to your journals</button>}
        </main>
      </>
    );
  }
  return (
    <>
      <Bar account={account} at="journals" />
      <main className="screen">
        <div className="screen-head">
          <Title key="shelf">Your journals</Title>
          <button type="button" className="primary" onClick={() => setMaking(true)}>New journal</button>
        </div>
        <Covers journals={journals.filter((journal) => !journal.isArchived)} />
        {archived.length > 0 && (
          <details className="bin">
            <summary>Put away ({archived.length})</summary>
            <Covers journals={archived} />
          </details>
        )}
      </main>
    </>
  );
}
