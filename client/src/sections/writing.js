// Writing is a small tree: lines, headings and lists, with words that can be bold or italic.
// Pages from before this hold plain words, which are turned into lines when opened.
const fromWords = (text) => ({
  type: 'doc',
  content: text.split('\n').map((line) => (line ? { type: 'paragraph', content: [{ type: 'text', text: line }] } : { type: 'paragraph' })),
});
export const docOf = ({ doc, text = '' }) => doc ?? fromWords(text);

const wordsIn = (part) => part.text ?? (part.content ?? []).map(wordsIn).join(part.type === 'paragraph' || part.type === 'heading' ? '' : ' ');
export const wordsOf = (content) => wordsIn(docOf(content)).trim();

export const withDoc = ({ prompt }, doc) => (prompt === undefined ? { doc } : { prompt, doc });
export const isDoc = (doc) => doc?.type === 'doc' && Array.isArray(doc.content);
