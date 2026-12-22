// Writes the current version, release date, downloads and stars of Decky Translator into the two pictures with numbers.
import fs from 'node:fs';

const repo = 'cat-in-a-box/Decky-Translator';
const get = async path => {
  const answer = await fetch(`https://api.github.com/repos/${repo}${path}`, { headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${process.env.GITHUB_TOKEN}` } });
  if (!answer.ok) throw new Error(`${path || '/'}: ${answer.status}`);
  return answer.json();
};

const releases = [];
for (let page = 1; ; page++) {
  const part = await get(`/releases?per_page=100&page=${page}`);
  releases.push(...part);
  if (part.length < 100) break;
}
const latest = await get('/releases/latest');
const { stargazers_count: stars } = await get('');
const downloads = releases.flatMap(release => release.assets).reduce((sum, asset) => sum + asset.download_count, 0);

const numbers = {
  version: latest.tag_name.replace(/^v/, ''),
  released: new Date(latest.published_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }),
  downloads: downloads.toLocaleString('en-US'),
  stars: stars.toLocaleString('en-US'),
};
const safe = text => text.replace(/[&<>]/g, sign => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[sign]);

for (const theme of ['dark', 'light']) {
  const file = `images/numbers-${theme}.svg`;
  let svg = fs.readFileSync(file, 'utf8');
  for (const [name, value] of Object.entries(numbers)) {
    const place = new RegExp(`(<text id="${name}"[^>]*>)[^<]*(</text>)`);
    if (!place.test(svg)) throw new Error(`no place for ${name} in ${file}`);
    svg = svg.replace(place, (_, open, close) => open + safe(value) + close);
  }
  fs.writeFileSync(file, svg);
}
console.log(numbers);
