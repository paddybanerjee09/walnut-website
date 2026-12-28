// Email and phone handlers may launch an app instead of a browser tab.
export const appTarget = { target: '_blank', rel: 'noopener noreferrer' } as const;
export const newTab = { ...appTarget, title: 'Opens in a new tab' } as const;
