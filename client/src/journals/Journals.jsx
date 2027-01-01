import { useToday } from '../tracking/useToday.js';
import Contents from './Contents.jsx';
import PageScreen from './PageScreen.jsx';
import Shelf from './Shelf.jsx';
import { useRoute } from './useRoute.js';

export default function Journals({ userId, account, today: fixedToday }) {
  const route = useRoute();
  const shared = { userId, account, today: useToday(fixedToday) };
  if (route.screen === 'page') return <PageScreen key={route.id} id={route.id} {...shared} />;
  if (route.screen === 'journal') return <Contents key={route.id} id={route.id} {...shared} />;
  return <Shelf {...shared} />;
}
