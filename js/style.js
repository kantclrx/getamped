export const LOOK = new URLSearchParams(globalThis.location?.search || '').get('look') === 'new' || new URLSearchParams(globalThis.location?.search || '').get('try') === 'tall'
