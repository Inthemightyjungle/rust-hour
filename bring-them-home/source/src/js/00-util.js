'use strict';
// Two editions come from this one source (build.py flips the flag):
//  - hosted on Claude: phones link through the artifact's room and aim with a thumb pad (the frame blocks motion sensors);
//  - standalone on any https host: phones link straight to the screen over WebRTC and aim by pointing (gyroscope).
const STANDALONE = false;
const PAGE_URL = STANDALONE ? location.href.split('#')[0] : 'https://claude.ai/artifact/EJDmyppbZ18ckqMXRMrH3e';
const ON_WEB = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';

const VW = 2100, VH = 900, HZ = 470, TAU = Math.PI * 2;      // the game screen is 21:9, drawn in these units
const DISF = '"Russo One", "Archivo Black", Impact, "Arial Black", sans-serif';      // heavy arcade lettering
const UIF = '"Chakra Petch", "Fira Sans", "Arial Narrow", sans-serif';
const PCOL = ['#ff7a3d', '#35d0ff', '#b6f23c', '#ff5fb7', '#ffd84a', '#b89cff'];
const C = { ink: '#0a0f15', paper: '#ece6d8', dim: '#93a1ad', rust: '#d2562a', amber: '#ffb347', signal: '#43e0c8', danger: '#ff4b3a', ok: '#5fe08a', gold: '#f2c14e', hud: '#6fd6e8' };

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const rnd = (a, b) => b === undefined ? Math.random() * (a === undefined ? 1 : a) : a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
const sleep = ms => new Promise(r => setTimeout(r, ms));
function srand(seed) { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16), t = k < 0 ? 0 : 255, p = Math.abs(k);
  const f = v => Math.round(v + (t - v) * p);
  return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')';
}
function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }

// Browser storage is a per-viewer convenience only (remembered callsign, room code); everything works without it.
function keep(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { } return null; }

const CODE_ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newCode() { let s = ''; for (let i = 0; i < 4; i++) s += CODE_ALPHA[(Math.random() * CODE_ALPHA.length) | 0]; return s; }
function cleanCode(v) { return String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); }
function cleanName(v) { return String(v || '').toUpperCase().replace(/[^A-Z0-9 _-]/g, '').trim().slice(0, 10); }
