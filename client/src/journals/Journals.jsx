import { useState } from 'react';
import { api } from '../accounts/api.js';
import Progress from '../progress/Progress.jsx';
import HabitsScreen from '../today/HabitsScreen.jsx';
import Today from '../today/Today.jsx';
import { useToday } from '../tracking/useToday.js';
import { useTracking } from '../tracking/useTracking.js';
import Contents from './Contents.jsx';
import PageScreen from './PageScreen.jsx';
import Shelf from './Shelf.jsx';
import { useRoute } from './useRoute.js';

export default function Journals({ userId, timeZone, weekStart = 'monday', recapsSeen, onUser, account, today: fixedToday }) {
  const route = useRoute();
  const today = useToday(fixedToday, timeZone);
  const tracking = { ...useTracking(userId, today), weekStart };
  const [seen, setSeen] = useState(recapsSeen ?? today);
  const markSeen = () => {
    setSeen(today);
    // Offering it again later does no harm, so a failure needs no message.
    api('PATCH', '/me', { recapsSeen: today }).then(({ user }) => onUser?.(user), () => {});
  };
  const shared = { userId, account, today, tracking };
  if (route.screen === 'page') return <PageScreen key={route.id} id={route.id} {...shared} />;
  if (route.screen === 'journal') return <Contents key={route.id} id={route.id} {...shared} />;
  if (route.screen === 'shelf') return <Shelf {...shared} />;
  if (route.screen === 'habits') return <HabitsScreen {...shared} />;
  if (route.screen === 'progress') return <Progress period={route.period} day={route.day && route.day < today ? route.day : today} {...shared} />;
  return <Today recaps={{ seen, onSeen: markSeen }} day={route.day && route.day < today ? route.day : today} {...shared} />;
}
