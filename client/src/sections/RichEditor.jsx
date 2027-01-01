import { Extension } from '@tiptap/core';
import { Placeholder } from '@tiptap/extensions';
import { Plugin } from '@tiptap/pm/state';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useEffect, useRef, useState } from 'react';
import Icon from '../editor/icons.jsx';
import { clearDraft, setDraftPending } from './drafts.js';

const PAUSE = 400;
export const MOST_CHARACTERS = 50_000;

// Stops new words when the writing is full. Older, longer writing stays whole and can be made shorter.
const lengthOf = (doc) => doc.textContent.length;
const Limit = Extension.create({
  name: 'limit',
  addOptions: () => ({ onFull: () => {} }),
  addProseMirrorPlugins() {
    const { onFull } = this.options;
    return [new Plugin({
      filterTransaction(change, { doc }) {
        const fits = !change.docChanged || lengthOf(change.doc) <= MOST_CHARACTERS || lengthOf(change.doc) <= lengthOf(doc);
        if (!fits) onFull();
        return fits;
      },
    })];
  },
});
const off = (...names) => Object.fromEntries(names.map((name) => [name, false]));
const PARTS = StarterKit.configure({
  heading: { levels: [3, 4] },
  ...off('blockquote', 'code', 'codeBlock', 'strike', 'underline', 'link', 'horizontalRule', 'trailingNode', 'dropcursor', 'gapcursor'),
});

const TOOLS = [
  ['Bold', 'bold', (e) => e.isActive('bold'), (c) => c.toggleBold()],
  ['Italic', 'italic', (e) => e.isActive('italic'), (c) => c.toggleItalic()],
  ['Heading', 'heading', (e) => e.isActive('heading'), (c) => c.toggleHeading({ level: 3 })],
  ['List', 'list', (e) => e.isActive('bulletList'), (c) => c.toggleBulletList()],
  ['Numbered list', 'numbers', (e) => e.isActive('orderedList'), (c) => c.toggleOrderedList()],
];
function Tools({ editor, label }) {
  const on = useEditorState({ editor, selector: ({ editor: now }) => Object.fromEntries(TOOLS.map(([name, , isOn]) => [name, isOn(now)])) });
  return (
    <div className="writing-tools">
      <div role="toolbar" aria-label={`Tools for ${label}`}>
        {TOOLS.map(([name, icon, , apply]) => (
          <button
            type="button"
            key={name}
            aria-label={name}
            title={name}
            aria-pressed={on[name]}
            onPointerDown={(event) => event.preventDefault()} // keeps the cursor in the writing
            onClick={() => apply(editor.chain().focus()).run()}
          >
            <Icon name={icon} />
          </button>
        ))}
      </div>
    </div>
  );
}

// Reports writing once, after a pause or on leaving, as DraftText does for plain boxes.
export default function RichEditor({ label, doc, onCommit }) {
  const [isFull, setIsFull] = useState(false);
  const agreed = useRef(doc); // the last writing this box and the page agreed on
  const pending = useRef(null); // writing the page does not have yet
  const timer = useRef();
  const latest = useRef();
  latest.current = onCommit;

  const [report] = useState(() => () => {
    clearTimeout(timer.current);
    clearDraft(report);
    if (!pending.current) return;
    agreed.current = pending.current.toJSON();
    pending.current = null;
    latest.current(agreed.current);
  });
  const editor = useEditor({
    extensions: [PARTS, Placeholder.configure({ placeholder: 'Write anything' }), Limit.configure({ onFull: () => queueMicrotask(() => setIsFull(true)) })],
    content: doc,
    editorProps: { attributes: { class: 'writing', role: 'textbox', 'aria-multiline': 'true', 'aria-label': label } },
    onUpdate: ({ editor: now }) => {
      pending.current = now.state.doc;
      setIsFull(false);
      setDraftPending(report, report);
      clearTimeout(timer.current);
      timer.current = setTimeout(report, PAUSE);
    },
    onBlur: report,
  }, [label]);

  // Only a change from outside, such as undo, may replace what is in the box.
  useEffect(() => {
    if (doc === agreed.current) return;
    agreed.current = doc;
    pending.current = null;
    clearTimeout(timer.current);
    clearDraft(report);
    editor.commands.setContent(doc, { emitUpdate: false });
  }, [doc, editor, report]);
  useEffect(() => () => report(), [report]);

  return (
    <div className="writing-box">
      <Tools editor={editor} label={label} />
      <EditorContent editor={editor} />
      {isFull && <p className="form-error" role="alert">This writing is full at 50,000 characters. Add another writing section to go on.</p>}
    </div>
  );
}
