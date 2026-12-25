// ภาพ ท่าทาง เสียง และเอฟเฟกต์ของของรุ่นใหม่ หนึ่งชิ้นหนึ่งไฟล์
import { TRY } from './trial.js';
import kite from './kite.view.js';
import clock from './clock.view.js';
import seal from './seal.view.js';
import soul from './soul.view.js';
import ring from './ring.view.js';
import flip from './flip.view.js';
import hero from './hero.view.js';
import hook from './hook.view.js';
import pan from './pan.view.js';
import comet from './comet.view.js';
import pool from './pool.view.js';
import bus from './bus.view.js';
import mag from './mag.view.js';
import scale from './scale.view.js';
import claw from './claw.view.js';
import loong from './loong.view.js';
import post from './post.view.js';
import fur from './fur.view.js';
import bow from './bow.view.js';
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
];
const trial = [
  claw,
  loong,
  post,
  bow,
]; // ของที่ยังไม่ปล่อย ดู trial.js
export const VIEWS = Object.fromEntries([...list, ...trial.filter(v => v.id === TRY)].map(v => [v.id, v]));
