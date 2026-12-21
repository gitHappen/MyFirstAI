'use strict';
const $ = (selector) => document.querySelector(selector);
const element = (tag, text, className) => { const node = document.createElement(tag); if (text != null) node.textContent = text; if (className) node.className = className; return node; };
const list = value => Array.isArray(value) ? value : [];
function safeLink(value) { try { const url = new URL(value, location.href); return ['https:', 'http:'].includes(url.protocol) ? url.href : null; } catch { return null; } }
function photo(parent, item) { const first = list(item.photoPaths || item.photos)[0]; if (!first) return; const path = typeof first === 'string' ? first : first.path; if (!path || (!path.startsWith('assets/images/wildlife/') && !/^data:image\/(png|jpeg|webp);base64,/.test(path)) || path.includes('..')) return; const img = element('img'); img.src = path; img.alt = (typeof first === 'object' && first.alt) || `${item.commonName || 'Field observation'} — photograph`; img.loading = 'lazy'; parent.append(img); }
function paragraph(parent, title, text) { parent.append(element('h3', title), element('p', text || 'Not yet documented.')); }
function lines(parent, title, values) { parent.append(element('h3', title)); if (!list(values).length) return parent.append(element('p', 'Not yet documented.')); const ul = element('ul'); values.forEach(value => ul.append(element('li', value))); parent.append(ul); }
function showProfile(animal) {
 const content = $('#profile-content'); content.replaceChildren(element('p', animal.taxonomicGroup, 'eyebrow'), element('h2', animal.commonName));
 content.append(element('span', animal.status === 'awaiting-field-notes' ? 'Awaiting notes and photos' : animal.status, 'status'));
 photo(content, animal);
 paragraph(content, 'Identification', `${animal.scientificName || 'Scientific name unknown'} · Confidence: ${animal.identificationConfidence || 'unknown'}`);
 lines(content, 'Habitat', animal.habitats); lines(content, 'Observed · physical traits', animal.observedTraits); lines(content, 'Observed · behavior', animal.observedBehaviors);
 lines(content, 'Questions to investigate', animal.researchQuestions);
 if (animal.diet?.summary) paragraph(content, `Diet · ${animal.diet.evidence || 'unknown'}`, animal.diet.summary);
 lines(content, 'Adaptations', animal.adaptations); lines(content, 'Ecological roles', animal.ecologicalRole);
 content.append(element('h3', 'Researched · sources')); if (!list(animal.sources).length) content.append(element('p', 'No external research sources added yet.'));
 list(animal.sources).forEach(source => { const row = element('p'); const href = safeLink(source.url); if (href) { const link = element('a', source.title || href, 'text-link'); link.href = href; link.rel = 'noopener noreferrer'; row.append(link); } else row.textContent = source.title || String(source); content.append(row); });
 $('#profile').showModal();
}
const state = {animals: []};
function renderAnimals() {
 const query = $('#search').value.trim().toLowerCase(); const group = $('#group').value; const habitat = $('#habitat').value;
 const matches = state.animals.filter(a => `${a.commonName} ${a.taxonomicGroup} ${a.scientificName || ''}`.toLowerCase().includes(query) && (!group || a.taxonomicGroup === group) && (!habitat || list(a.habitats).includes(habitat)));
 $('#count').textContent = `${matches.length} candidate record${matches.length === 1 ? '' : 's'}`; const container = $('#animals'); container.replaceChildren();
 matches.forEach((animal, index) => { const card = element('article', null, 'card'); if (list(animal.photoPaths).length) photo(card, animal); else { const art = element('div', null, 'specimen'); art.setAttribute('aria-hidden','true'); art.append(element('span', ['◎','⌁','◉'][index % 3], 'symbol'), element('small','PHOTO TO COME')); card.append(art); } const body = element('div',null,'card-body'); body.append(element('span',animal.taxonomicGroup,'card-group'),element('h3',animal.commonName),element('span',animal.status === 'awaiting-field-notes' ? 'Awaiting notes & photos' : animal.status,'status'),element('p',animal.scientificName || 'Species identification pending')); const button=element('button','Open record'); button.type='button'; button.setAttribute('aria-label',`Open ${animal.commonName} record`); button.append(element('span','→')); button.addEventListener('click',()=>showProfile(animal)); body.append(button);card.append(body);container.append(card); });
 if (!matches.length) container.append(element('p','No records match. Try another search or group.'));
}
function empty(container, title, description) { const box=element('div',null,'empty-state');box.append(element('span','—','number'),element('h3',title),element('p',description));container.append(box); }
async function load(name){const response=await fetch(`data/${name}.json`);if(!response.ok)throw new Error(`Could not load ${name}`);const data=await response.json();if(!Array.isArray(data))throw new Error(`Expected a collection for ${name}`);return data;}
const ranks = ['kingdom', 'phylum', 'class', 'order', 'family', 'genus', 'species'];
function renderTaxonomy() {
 const root = $('#taxonomy-tree'); root.replaceChildren();
 function branch(parent, animals, level) {
  if (level === ranks.length) { animals.forEach(animal => { const button = element('button', animal.commonName, 'tree-animal'); button.type = 'button'; button.addEventListener('click', () => showProfile(animal)); parent.append(button); }); return; }
  const rank = ranks[level]; const groups = new Map();
  animals.forEach(animal => { const name = animal.taxonomy?.[rank]?.trim() || 'Unclassified'; if (!groups.has(name)) groups.set(name, []); groups.get(name).push(animal); });
  [...groups].sort(([a],[b]) => a.localeCompare(b)).forEach(([name, members]) => {
   const details = element('details'); details.open = level === 0;
   const summary = element('summary', `${rank[0].toUpperCase() + rank.slice(1)} · ${name} (${members.length})`); details.append(summary);
   const children = element('div', null, 'tree-children'); branch(children, members, level + 1); details.append(children); parent.append(details);
  });
 }
 branch(root, state.animals, 0);
 const empty = !root.childElementCount;
 if (empty) root.textContent = 'No animals to classify yet.';
 $('#expand-tree').disabled = empty;
 $('#collapse-tree').disabled = empty;
}

function setTreeOpen(open) {
 $('#taxonomy-tree').querySelectorAll('details').forEach(detail => {
  detail.open = open;
 });
}
$('#expand-tree').addEventListener('click', () => setTreeOpen(true));
$('#collapse-tree').addEventListener('click', () => setTreeOpen(false));

async function init(){try{const animals=await load('animals');state.animals=animals;for(const [selector,values] of [['#group',animals.map(a=>a.taxonomicGroup)],['#habitat',animals.flatMap(a=>list(a.habitats))]]) [...new Set(values)].sort().forEach(value=>{const option=element('option',value);option.value=value;$(selector).append(option);});renderAnimals();renderTaxonomy();state.ready=true;window.dispatchEvent(new Event('collection-ready'));}catch(error){$('#taxonomy-tree').textContent='The animal collection could not load. Reload to try again.';$('#load-error').hidden=false;$('#load-error').textContent='The collection could not load. Please reload, or check the JSON files and serve this site over HTTP. No records have been replaced with sample observations.';console.error(error);}}
$('#search').addEventListener('input',renderAnimals);$('#group').addEventListener('change',renderAnimals);$('#habitat').addEventListener('change',renderAnimals);$('#close-profile').addEventListener('click',()=>$('#profile').close());$('#profile').addEventListener('click',event=>{if(event.target===$('#profile')){const r=event.target.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)event.target.close();}});init();
