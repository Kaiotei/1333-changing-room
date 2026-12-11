/* Changing Room - background set on the cyclorama wall, Oct 15 2026.
 *
 * A neon sign with the shop's text and an optional glowing cross, both from config.js.
 *   - The cross stands on the wall straight behind the figure (the -z side, which
 *     is what the default camera faces), rising above the head.
 *   - The sign hangs on the wall 25deg to the right of it.
 *
 * Glow is painted into canvas textures (blurred passes plus a bright core), the
 * usual way to fake neon without a bloom pass. Static: nothing pulses. No
 * shadows cast; both sit on the wall at radius ~12.3, past the camera's
 * maxDistance, so neither can come between the camera and the figure.
 */

import * as THREE from 'three';
import { CYC } from './materials.js?v=1';

const WALL_R = CYC.FLOOR_R + CYC.COVE_R;   /* 12.4, the vertical wall */
const ACID = '#c8ff2f';
const WARM = '#ffeccc';

function glowMaterial(tex) {
  return new THREE.MeshBasicMaterial({
    map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  });
}

function canvasTex(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { c, x: c.getContext('2d'), tex };
}

/* ------------------------------------------------------------- cross --- */

function buildCross() {
  const g = new THREE.Group();
  const H = 4.6, W = 2.7, T = 0.2, BAR = 0.7;   /* bar centre at 70% of height */
  const core = new THREE.MeshBasicMaterial({ color: new THREE.Color(WARM) });
  const post = new THREE.Mesh(new THREE.BoxGeometry(T, H, 0.12), core);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(W, T, 0.12), core);
  bar.position.y = H * (BAR - 0.5);
  g.add(post, bar);

  /* soft glow plane behind the beams, painted in the same proportions */
  const M = 1.1, PX = 110;
  const pw = W + 2 * M, ph = H + 2 * M;
  const { c, x, tex } = canvasTex(Math.round(pw * PX), Math.round(ph * PX));
  const cx = c.width / 2, top = M * PX, t = T * PX;
  const rects = (pad) => {
    x.fillRect(cx - t / 2 - pad, top - pad, t + pad * 2, H * PX + pad * 2);
    x.fillRect(cx - (W * PX) / 2 - pad, top + H * PX * (1 - BAR) - t / 2 - pad, W * PX + pad * 2, t + pad * 2);
  };
  x.fillStyle = WARM;
  x.shadowColor = WARM;
  [[90, 0.35], [45, 0.5], [18, 0.8]].forEach(([blur, a]) => {
    x.globalAlpha = a; x.shadowBlur = blur; rects(0);
  });
  x.globalAlpha = 1; x.shadowBlur = 0;
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), glowMaterial(tex));
  glow.position.z = -0.08;
  g.add(glow);
  return g;
}

/* -------------------------------------------------------------- sign --- */

function buildSign(text) {
  const PW = 4.4, PH = 1.6;
  const { c, x, tex } = canvasTex(1100, 400);
  const paint = () => {
    x.clearRect(0, 0, c.width, c.height);
    x.font = '700 230px "Bricolage Grotesque", system-ui, sans-serif';
    const fs = Math.min(230, Math.floor(230 * 1000 / Math.max(1, x.measureText(text).width)));   /* long text fits the tube */
    x.font = '700 ' + fs + 'px "Bricolage Grotesque", system-ui, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineJoin = 'round';
    const X = c.width / 2, Y = c.height / 2 + 8;
    /* tube glow, widest first */
    x.strokeStyle = ACID;
    x.shadowColor = ACID;
    [[60, 14, 0.45], [28, 10, 0.7], [10, 7, 1]].forEach(([blur, lw, a]) => {
      x.globalAlpha = a; x.shadowBlur = blur; x.lineWidth = lw; x.strokeText(text, X, Y);
    });
    /* hot core of the tube */
    x.globalAlpha = 1; x.shadowBlur = 0; x.lineWidth = 3;
    x.strokeStyle = '#f4ffd8';
    x.strokeText(text, X, Y);
    tex.needsUpdate = true;
  };
  paint();
  /* repaint once the display font is actually available to canvas */
  if (document.fonts && document.fonts.load) {
    document.fonts.load('700 230px "Bricolage Grotesque"').then(paint, () => {});
  }
  return new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), glowMaterial(tex));
}

/* --------------------------------------------------------------- set --- */

/* Faces a wall-mounted piece at the centre: a plane's +z normal turned by
   rotY points at (sin rotY, 0, cos rotY). */
function onWall(obj, angle, r, y) {
  const px = Math.sin(angle) * r, pz = -Math.cos(angle) * r;
  obj.position.set(px, y, pz);
  obj.rotation.y = Math.atan2(-px, -pz);
  return obj;
}

export function buildStudioProps(groundY) {
  const group = new THREE.Group();
  group.position.y = groundY;
  const wallBase = CYC.COVE_R;   /* local height where the wall turns vertical */

  /* cross: bottom just above the cove, top well over the head */
  const C = window.CHANGINGROOM_CONFIG || {};
  if (C.cross) group.add(onWall(buildCross(), 0, WALL_R - 0.45, wallBase + 2.2));
  /* sign: 25deg right, centre pulled in so its flat ends clear the curved wall */
  const sign = String(C.sign == null ? '' : C.sign).slice(0, 16);
  if (sign) group.add(onWall(buildSign(sign), THREE.MathUtils.degToRad(25), WALL_R - 0.3, wallBase + 1.7));
  return group;
}
