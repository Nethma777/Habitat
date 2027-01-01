import { useRef, useState } from 'react';
import { api } from '../accounts/api.js';
import { trackingKey } from '../App.jsx';
import Icon from '../editor/icons.jsx';
import { isPage, load } from '../editor/storage.js';
import { toServer } from '../editor/usePageSave.js';
import DraftText from '../sections/DraftText.jsx';
import Gallery, { MonthOptions, readMonth } from './Gallery.jsx';
import JournalCover from './JournalCover.jsx';
import JournalForm from './JournalForm.jsx';
import { AskFirst, Bar, Title, Waiting } from './Parts.jsx';
import { MONTHS } from './templates.js';
import { useLoad } from './useLoad.js';
import { go } from './useRoute.js';

const TRIAL = 'habitat:trial:page';
const TRIAL_MARKS = 'habitat:trial:tracking';

// The page a person decorated before accounts existed. It is offered once, and its marks come along.
function OldPage({ journal, userId, onProblem }) {
  const [page] = useState(() => load(TRIAL, isPage));
  if (!page) return null;
  const add = async () => {
    try {
      const made = await api('POST', `/journals/${journal.id}/pages`, { type: 'month', month: null, ...toServer(page) });
      const marks = localStorage.getItem(TRIAL_MARKS);
      if (marks && !localStorage.getItem(trackingKey(userId))) localStorage.setItem(trackingKey(userId), marks);
      localStorage.removeItem(TRIAL); // it is in the account now
      localStorage.removeItem(TRIAL_MARKS);
      go(`/page/${made.page.id}`);
    } catch (error) {
      onProblem(error.message);
    }
  };
  return (
    <div className="old-page">
      <p>You decorated a page in this browser before you had an account.</p>
      <button type="button" onClick={add}>Add it to this journal</button>
    </div>
  );
}

function OrganizeRow({ page, index, count, journals, act }) {
  const { id, title } = page;
  const sending = useRef(null); // a name on its way, so Enter and then leaving the box send it once
  const change = (changes) => act('PATCH', `/pages/${id}`, changes);
  const button = (label, icon, onClick, disabled) => (
    <button type="button" className="icon-button" aria-label={label} title={label} disabled={disabled} onClick={onClick}><Icon name={icon} /></button>
  );
  return (
    <li className="organize-row">
      <DraftText
        wholeOnly
        maxLength={80}
        aria-label={`Name of ${title}`}
        value={title}
        onCommit={(text) => {
          const next = text.trim();
          if (!next || next === title) return title;
          if (next !== sending.current) {
            sending.current = next;
            change({ title: next }).then(() => { sending.current = null; });
          }
          return next;
        }}
      />
      <select aria-label={`Place of ${title}`} value={page.month ?? ''} onChange={(event) => change({ month: readMonth(event) })}><MonthOptions /></select>
      {journals.length > 1 && (
        <select aria-label={`Journal of ${title}`} value={page.journalId} onChange={(event) => change({ journalId: Number(event.target.value) })}>
          {journals.map((journal) => <option key={journal.id} value={journal.id}>{journal.name}</option>)}
        </select>
      )}
      <span className="organize-buttons">
        {button(`Move ${title} up`, 'up', () => change({ position: index - 1 }), index === 0)}
        {button(`Move ${title} down`, 'down', () => change({ position: index + 1 }), index === count - 1)}
        {button(`Copy ${title}`, 'copy', () => act('POST', `/pages/${id}/copy`))}
        {button(`Move ${title} to the bin`, 'remove', () => act('POST', `/pages/${id}/remove`))}
      </span>
    </li>
  );
}

export default function Contents({ id, userId, today, account }) {
  const { data, problem, reload } = useLoad(`/journals/${id}`);
  const all = useLoad('/journals');
  const [panel, setPanel] = useState(null); // 'add', 'organize', 'settings' or closed
  const [failed, setFailed] = useState(null);
  if (!data) return <Waiting account={account} problem={problem} onRetry={reload} />;

  const { journal, pages, bin } = data;
  const act = async (method, path, body) => {
    setFailed(null);
    try {
      await api(method, path, body);
    } catch (error) {
      setFailed(error.message);
    }
    await reload();
  };
  const toggle = (name) => () => setPanel(panel === name ? null : name);
  const groups = [null, ...MONTHS.keys()]
    .map((key) => (key === null ? { name: 'General', month: null } : { name: MONTHS[key], month: key + 1 }))
    .map((group) => ({ ...group, pages: pages.filter((page) => page.month === group.month) }))
    .filter((group) => group.pages.length);

  return (
    <>
      <Bar account={account} />
      <main className="screen">
        <a className="back" href="#/">Your journals</a>
        <div className="contents-head">
          <div className="contents-cover" aria-hidden="true"><JournalCover journal={journal} /></div>
          <div>
            <Title>{journal.name}</Title>
            <div className="screen-actions">
              <button type="button" className="primary" aria-expanded={panel === 'add'} onClick={toggle('add')}>Add a page</button>
              {pages.length > 0 && <button type="button" aria-pressed={panel === 'organize'} onClick={toggle('organize')}>Organize</button>}
              <button type="button" aria-expanded={panel === 'settings'} onClick={toggle('settings')}>Journal settings</button>
            </div>
          </div>
        </div>
        {failed && <p className="form-error" role="alert">{failed}</p>}
        {panel === 'add' && <Gallery journal={journal} today={today} onClose={() => setPanel(null)} />}
        {panel === 'settings' && (
          <section className="settings" aria-label="Journal settings">
            <JournalForm
              journal={journal}
              action="Save"
              onSend={async (changes) => {
                await api('PATCH', `/journals/${id}`, changes);
                await reload();
                setPanel(null);
              }}
            />
            <div className="screen-actions">
              <button type="button" onClick={() => act('PATCH', `/journals/${id}`, { isArchived: !journal.isArchived })}>
                {journal.isArchived ? 'Put back on the shelf' : 'Put away'}
              </button>
              <AskFirst
                label="Delete journal"
                question={`Delete "${journal.name}" and all ${pages.length + bin.length} of its pages? This can't be undone.`}
                onYes={async () => {
                  try {
                    await api('DELETE', `/journals/${id}`);
                    go('/');
                  } catch (error) {
                    setFailed(error.message);
                  }
                }}
              />
            </div>
          </section>
        )}
        <OldPage journal={journal} userId={userId} onProblem={setFailed} />
        {groups.length === 0 && panel !== 'add' && <p>This journal is empty. Add your first page to begin.</p>}
        {groups.map((group) => (
          <section className="month" key={group.name} aria-label={group.name}>
            <h2>{group.name}</h2>
            <ol>
              {group.pages.map((page, index) =>
                panel === 'organize' ? (
                  <OrganizeRow key={page.id} page={page} index={index} count={group.pages.length} journals={all.data?.journals ?? []} act={act} />
                ) : (
                  <li key={page.id}><a href={`#/page/${page.id}`}>{page.title}</a></li>
                ),
              )}
            </ol>
          </section>
        ))}
        {bin.length > 0 && (
          <details className="bin">
            <summary>Bin ({bin.length})</summary>
            <ul>
              {bin.map((page) => (
                <li key={page.id}>
                  <span>{page.title}</span>
                  <small>{page.daysLeft} {page.daysLeft === 1 ? 'day' : 'days'} left</small>
                  <button type="button" aria-label={`Restore ${page.title}`} onClick={() => act('POST', `/pages/${page.id}/restore`)}>Restore</button>
                  <AskFirst label={`Delete ${page.title} for good`} short="Delete" question={`Delete "${page.title}" for good?`} onYes={() => act('DELETE', `/pages/${page.id}`)} />
                </li>
              ))}
            </ul>
          </details>
        )}
      </main>
    </>
  );
}
