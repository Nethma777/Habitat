export const svg = (viewBox, children) => (
  <svg viewBox={viewBox} width="100%" height="100%" aria-hidden="true" focusable="false">
    {children}
  </svg>
);
