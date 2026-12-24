// ตัวลอง: ลานขนาดเท่าลานกลม มีกำแพงสี่แผ่นกับเสาหนึ่งต้นที่พังได้   เปิดด้วย ?try=wall เท่านั้น กติกาของชิ้นอยู่ใน js/solid.js ภาพอยู่ใน wall.view.js
import { DMath } from '../dmath.js'; import { solidMap, wall, pillar } from '../solid.js';
const { sin, cos, PI } = DMath;
export const makeWall = ring => solidMap({ name: 'ลองกำแพงพัง', seats: [2, 4], round: 1, close: ring.close, R: ring.R, say: 'ซัดเขาทะลุกำแพง ยิ่งร้าวยิ่งพังง่าย', spawn: (i, n) => [sin(2 * PI * i / n) * 2.3, cos(2 * PI * i / n) * 2.3], solid: [wall(1.40, 3.5), wall(-1.40, 3.5), wall(-2.75, 6.8, 1.5, .45, 1.6), wall(.45, 6.8, 1.5, .45, 1.6), pillar(1.5, -2.3)] });
