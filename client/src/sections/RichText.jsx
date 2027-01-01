const TAGS = { paragraph: 'p', heading: 'h3', bulletList: 'ul', orderedList: 'ol', listItem: 'li' };

function Part({ part }) {
  if (part.type === 'hardBreak') return <br />;
  if (part.type === 'text') {
    return (part.marks ?? []).reduce((words, { type }) => (type === 'bold' ? <strong>{words}</strong> : type === 'italic' ? <em>{words}</em> : words), part.text);
  }
  const Tag = part.type === 'heading' && part.attrs?.level === 4 ? 'h4' : TAGS[part.type];
  if (!Tag) return null;
  return <Tag start={part.type === 'orderedList' ? part.attrs?.start : undefined}><Parts of={part} /></Tag>;
}
const Parts = ({ of: { content = [] } }) => content.map((part, i) => <Part key={i} part={part} />);

// Shows writing without the tools to change it. Words are only ever shown as words, never run as code.
export default function RichText({ doc }) {
  return <div className="writing"><Parts of={doc} /></div>;
}
