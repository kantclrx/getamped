// กติกาของของรุ่นใหม่ หนึ่งชิ้นหนึ่งไฟล์ (วิธีเขียนอยู่ใน docs/kits.md) เพิ่มของ = เพิ่มสองบรรทัดนี้ และอีกสองบรรทัดใน views.js
// ไฟล์ในกลุ่มนี้ห้าม import อะไรที่เกี่ยวกับภาพ และห้ามใช้ Math ตรงๆ ให้ใช้ S.Math
import { TRY } from './trial.js';
import kite from './kite.js';
import clock from './clock.js';
import seal from './seal.js';
import soul from './soul.js';
import ring from './ring.js';
import flip from './flip.js';
import hero from './hero.js';
import hook from './hook.js';
import pan from './pan.js';
import comet from './comet.js';
import pool from './pool.js';
import bus from './bus.js';
import mag from './mag.js';
import scale from './scale.js';
import claw from './claw.js';
import loong from './loong.js';
import post from './post.js';
import fur from './fur.js';
import bow from './bow.js';
const list = [
  kite,
  clock,
  seal,
  soul,
  ring,
  flip,
  hero,
  hook,
  pan,
  comet,
  pool,
  bus,
  mag,
  scale,
  fur,
  loong,
];
const trial = [
  claw,
  post,
  bow,
]; // ของที่ยังไม่ปล่อย ดู trial.js
export const KITS = Object.fromEntries([...list, ...trial.filter(k => k.id === TRY)].map(k => [k.id, k]));
