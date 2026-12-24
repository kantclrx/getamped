// ลุคใหม่เป็นค่าปกติแล้ว   ?look=old = ภาพแบบเดิม เก็บไว้อีกหนึ่งรุ่น
export const LOOK = new URLSearchParams(globalThis.location?.search || '').get('look') !== 'old' || new URLSearchParams(globalThis.location?.search || '').get('try') === 'tall'
