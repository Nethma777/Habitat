// crypto.randomUUID is missing when a phone opens the trial over plain http, so ids are made here.
let count = 0;
export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}-${(count += 1)}`;
