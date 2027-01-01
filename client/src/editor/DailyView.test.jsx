import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DailyView from './DailyView.jsx';
import { createStarterPage } from './page.js';
import { createSampleTracking } from '../tracking/tracking.js';

const show = (props) =>
  render(<DailyView page={createStarterPage('June')} tracking={createSampleTracking('2027-06-04')} today="2027-06-04" onToggle={() => {}} onSectionChange={() => {}} {...props} />);

test('shows every section in page order, without decorations', () => {
  show();
  expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual(['June', 'Habits', 'Goals', 'Notes']);
  expect(screen.queryByText('small steps count too')).toBeNull();
});
test('shows the last seven days and lets each be marked', async () => {
  const onToggle = vi.fn();
  show({ onToggle });
  expect(screen.getByLabelText('Read, 29 May')).toBeInTheDocument();
  expect(screen.queryByLabelText('Read, 28 May')).toBeNull();
  expect(screen.queryByLabelText('Read, 5 June')).toBeNull();
  await userEvent.click(screen.getByLabelText('Read, 4 June'));
  expect(onToggle).toHaveBeenCalledWith(expect.objectContaining({ id: 'read' }), '2027-06-04');
});
test('a change reports which section it belongs to', async () => {
  const onSectionChange = vi.fn();
  show({ onSectionChange });
  await userEvent.click(screen.getByLabelText('Finish one book'));
  expect(onSectionChange).toHaveBeenCalledWith('goals', { content: { items: expect.any(Array) } });
});
