// AST -> display tree -> SVG. Pure layout code; no knowledge of the page around it.
import { blockToString } from '../core/blocks.js';
import { lookupRoot } from '../data/lexicon.js';
import { digitsToSpoken } from '../data/digits.js';
import { blockGloss } from '../translate/interlinear.js';

/** Display node: { label, sub, kind, children } */
function leaf(p, lang) {
  if (p.kind === 'lit') return { label: p.spoken ? `we ${p.value} ze` : `"${p.value}"`, sub: 'literal', kind: 'value', children: [] };
  if (p.kind === 'json' || p.kind === 'ref') return { label: p.value, sub: p.kind === 'ref' ? 'reference' : 'JSON', kind: 'value', children: [] };
  if (p.kind === 'num') return { label: p.spoken ? digitsToSpoken(p.value) : p.value, sub: p.spoken ? `= ${p.value}` : 'number', kind: 'value', children: [] };
  const e = lookupRoot(p.value);
  return { label: p.value, sub: e ? (lang === 'hu' ? e.hu.n : e.en.n) : 'unknown root', kind: 'root', children: [] };
}

export function displayTree(n, lang = 'en') {
  switch (n.type) {
    case 'Text': return n.sentences.length === 1 ? displayTree(n.sentences[0], lang) : { label: 'Text', kind: 'struct', children: n.sentences.map((s) => displayTree(s, lang)) };
    case 'Sentence': return { label: 'Sentence', sub: n.question ? 'ku: yes/no question' : null, kind: 'struct', children: [displayTree(n.body, lang)] };
    case 'And': return { label: 'ce', sub: 'AND', kind: 'struct', children: n.items.map((x) => displayTree(x, lang)) };
    case 'Or': return { label: 'jo', sub: 'OR', kind: 'struct', children: n.items.map((x) => displayTree(x, lang)) };
    case 'Group': return { label: 'zo … ze', sub: 'group', kind: 'struct', children: [displayTree(n.body, lang)] };
    case 'Conditional': return {
      label: 'hi … ze', sub: 'IF', kind: 'struct',
      children: [
        { label: 'condition', kind: 'edge', children: [displayTree(n.condition, lang)] },
        { label: 'then', kind: 'edge', children: [displayTree(n.then, lang)] },
      ],
    };
    case 'Clause': return {
      label: 'Clause', sub: n.implicitSubject ? `subject: ${n.implicitSubject}` : null, kind: 'clause',
      children: n.phrases.map((p) => displayTree(p, lang)),
    };
    case 'Phrase': {
      const children = [];
      const compounds = n.coord.items.map((c) => (c.parts.length === 1 ? leaf(c.parts[0], lang) : { label: 'compound', sub: 'head-final', kind: 'edge', children: c.parts.map((p) => leaf(p, lang)) }));
      if (compounds.length === 1) children.push(compounds[0]);
      else children.push({ label: n.coord.ops.join(' / '), sub: 'coordination', kind: 'struct', children: compounds });
      if (n.sub) children.push({ label: 'ke … ze', sub: n.block.kind === 'pred' ? 'that-clause' : 'relative clause', kind: 'struct', children: [displayTree(n.sub, lang)] });
      return { label: blockToString(n.block), sub: blockGloss(n.block)[lang], kind: n.block.kind, children };
    }
    default: return { label: n.type, kind: 'struct', children: [] };
  }
}

// ── layout & SVG ────────────────────────────────────────────────────────────
const ROW = 74;
const GAP = 14;
const CHAR = 7.2;
const PAD = 12;

function measure(node) {
  node.w = Math.max(node.label.length, (node.sub ?? '').length * 0.85) * CHAR + PAD * 2;
  node.children.forEach(measure);
  const childW = node.children.reduce((s, c) => s + c.span, 0) + GAP * Math.max(0, node.children.length - 1);
  node.span = Math.max(node.w, childW);
}

function place(node, x, depth) {
  node.y = depth * ROW + 20;
  if (!node.children.length) { node.x = x + node.span / 2; return; }
  const childW = node.children.reduce((s, c) => s + c.span, 0) + GAP * (node.children.length - 1);
  let cx = x + (node.span - childW) / 2;
  for (const c of node.children) { place(c, cx, depth + 1); cx += c.span + GAP; }
  node.x = (node.children[0].x + node.children[node.children.length - 1].x) / 2;
}

function depthOf(n) { return 1 + Math.max(0, ...n.children.map(depthOf)); }

const SVGNS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs, text) => {
  const el = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text !== undefined) el.textContent = text;
  return el;
};

/** @returns {SVGSVGElement} */
export function renderAstSvg(ast, lang = 'en') {
  const root = displayTree(ast, lang);
  measure(root);
  place(root, 10, 0);
  const width = root.span + 20;
  const height = depthOf(root) * ROW + 10;
  const svg = s('svg', { width, height, viewBox: `0 0 ${width} ${height}`, class: 'ast-svg', role: 'img', 'aria-label': 'Abstract syntax tree' });
  const edges = s('g', { class: 'edges' });
  const nodes = s('g', { class: 'nodes' });
  svg.append(edges, nodes);
  const walk = (n) => {
    for (const c of n.children) {
      const y1 = n.y + 34;
      const y2 = c.y;
      edges.append(s('path', { d: `M${n.x},${y1} C${n.x},${(y1 + y2) / 2} ${c.x},${(y1 + y2) / 2} ${c.x},${y2}` }));
      walk(c);
    }
    const g = s('g', { class: `node ${n.kind}`, transform: `translate(${n.x - n.w / 2},${n.y})` });
    g.append(s('rect', { width: n.w, height: 34, rx: 8 }));
    g.append(s('text', { x: n.w / 2, y: n.sub ? 14 : 21, class: 'label' }, n.label));
    if (n.sub) g.append(s('text', { x: n.w / 2, y: 27, class: 'sub' }, n.sub));
    nodes.append(g);
  };
  walk(root);
  return svg;
}

// ── PNG export ──────────────────────────────────────────────────────────────
// The tree is styled by CSS variables (light/dark theme). An SVG drawn into a canvas does not see the page's
// CSS, so the computed styles of the live tree are copied onto a clone first: the PNG matches the current theme.
const STYLE_PROPS = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'font-family', 'font-size', 'font-weight', 'text-anchor'];

/** @param {SVGSVGElement} svg rendered and attached tree @param {string} background CSS colour @returns {Promise<Blob>} */
export function astToPng(svg, background, scale = 2) {
  const clone = svg.cloneNode(true);
  const src = svg.querySelectorAll('*');
  const dst = clone.querySelectorAll('*');
  src.forEach((el, k) => {
    const cs = getComputedStyle(el);
    for (const p of STYLE_PROPS) dst[k].setAttribute(p, cs.getPropertyValue(p));
  });
  const w = Number(svg.getAttribute('width'));
  const h = Number(svg.getAttribute('height'));
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.insertBefore(s('rect', { x: 0, y: 0, width: w, height: h, fill: background }), clone.firstChild);
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }));
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = w * scale;
      canvas.height = h * scale;
      const ctx = canvas.getContext('2d');
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png');
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('PNG export failed')); };
    img.src = url;
  });
}
