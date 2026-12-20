// Builds the site: node src/build.js  (run from the repository root, after `npm install` in src/)
// Reads src/*.md, writes *.html in the repository root. Formulas are rendered at build time with KaTeX.
const fs = require('fs');
const path = require('path');
const katex = require('katex');

const SRC = __dirname;
const OUT = process.argv[2] || path.join(__dirname, '..');

const pages = [
  { slug: 'curriculum', title: 'Curriculum', sub: 'curriculum vitae' },
  { slug: 'research', title: 'Research', sub: 'research interests' },
  { slug: 'publications', title: 'Publications', sub: 'in reverse chronological order' },
  { slug: 'talks', title: 'Talks', sub: 'selected invited talks' },
  { slug: 'mentoring', title: 'Mentoring', sub: 'postdocs, theses and internships supervised' },
  { slug: 'outside', title: 'Outside mathematics', sub: 'things I care about when I am not doing mathematics' },
];

const profiles = [
  ['Google Scholar', 'https://scholar.google.com/citations?user=ayL5qKwAAAAJ&hl=en'],
  ['arXiv', 'https://arxiv.org/search/math?searchtype=author&query=De+Pascale,+L'],
  ['ORCID', 'https://orcid.org/0000-0002-1054-5544'],
  ['cvgmt', 'https://cvgmt.sns.it/person/147/'],
  ['email', 'mailto:luigi.depascale@unifi.it'],
];

let usedMath = false;
const esc = s => s.replace(/&(?![a-zA-Z]+;|#\d+;)/g, '&amp;');
const tex = (s, display) => {
  usedMath = true;
  return katex.renderToString(s.trim(), { displayMode: !!display, throwOnError: true });
};

function inline(s) {
  return s.split(/(\$[^$]+\$)/).map(part => {
    if (/^\$[^$]+\$$/.test(part)) return tex(part.slice(1, -1));
    return esc(part).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => `<a href="${u}">${t}</a>`);
  }).join('');
}

function render(md) {
  const lines = md.split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (l.startsWith('### ')) { out.push(`<h3>${inline(l.slice(4))}</h3>`); i++; continue; }
    if (l.startsWith('## ')) { out.push(`<h2>${inline(l.slice(3))}</h2>`); i++; continue; }
    if (l.trim() === '---') { out.push('<hr>'); i++; continue; }
    if (l.trim() === '$$') {
      const buf = []; i++;
      while (lines[i].trim() !== '$$') buf.push(lines[i++]);
      i++;
      out.push(`<div class="display">${tex(buf.join('\n'), true)}</div>`);
      continue;
    }
    if (l.startsWith('- ')) {
      const items = [];
      while (i < lines.length && lines[i].startsWith('- ')) items.push(`<li>${inline(lines[i++].slice(2))}</li>`);
      out.push(`<ul>\n${items.join('\n')}\n</ul>`);
      continue;
    }
    const ref = l.match(/^\[(\d+)\] (.*)$/);
    if (ref) { out.push(`<p class="ref"><span class="num">[${ref[1]}]</span>${inline(ref[2])}</p>`); i++; continue; }
    out.push(`<p>${inline(l)}</p>`); i++;
  }
  return out.join('\n');
}

const nav = current => '<nav class="pages">' + pages.map(p =>
  `<a href="${p.slug}.html"${p.slug === current ? ' aria-current="page"' : ''}>${p.title.toLowerCase()}</a>`
).join(' <span class="dot">⋅</span> ') + '</nav>';

function shell({ title, description, body, math }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
${math ? '<link rel="stylesheet" href="katex/katex.min.css">\n' : ''}<link rel="stylesheet" href="style.css">
</head>
<body>
${body}
</body>
</html>
`;
}

// Home
usedMath = false;
const bio = render(fs.readFileSync(path.join(SRC, 'home.md'), 'utf8'));
const homeBody = `<main class="home">
<h1>Luigi De Pascale</h1>
<div class="intro">
<img src="photo.jpg" alt="Luigi De Pascale opening a conference" width="720" height="960">
<div>
<p class="sub">personal pages</p>
<p class="links">${profiles.map(([t, u]) => `<a href="${esc(u)}">${t}</a>`).join(' <span class="dot">⋅</span> ')}</p>
</div>
</div>
${nav(null)}
${bio}
<hr>
<address>Dipartimento di Matematica e Informatica “Ulisse Dini”, Università degli Studi di Firenze<br>Viale Morgagni 67/a, 50134 Firenze, Italy</address>
</main>`;
fs.writeFileSync(path.join(OUT, 'index.html'), shell({
  title: 'Luigi De Pascale',
  description: 'Luigi De Pascale, mathematician at the University of Florence. Calculus of variations and optimal transport.',
  body: homeBody, math: usedMath,
}));

// Other pages
for (const p of pages) {
  usedMath = false;
  const content = render(fs.readFileSync(path.join(SRC, p.slug + '.md'), 'utf8'));
  const body = `<header class="site">
<a class="name" href="./">Luigi De Pascale</a>
${nav(p.slug)}
</header>
<main>
<h1>${p.title}</h1>
<p class="sub">${p.sub}</p>
${content}
</main>`;
  fs.writeFileSync(path.join(OUT, p.slug + '.html'), shell({
    title: `${p.title} · Luigi De Pascale`,
    description: `${p.title} of Luigi De Pascale, University of Florence.`,
    body, math: usedMath,
  }));
}
console.log('built', pages.length + 1, 'pages into', OUT);
