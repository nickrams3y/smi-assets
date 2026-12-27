const fs=require('fs'),vm=require('vm'),assert=require('assert');
const data=JSON.parse(fs.readFileSync(__dirname+'/../articles.json','utf8'));
const context={window:{}};vm.createContext(context);vm.runInContext(fs.readFileSync(__dirname+'/../hub.js','utf8'),context);
const rank=(q,c)=>context.window.SMI_SUPPORT.rank(data.articles,q,c);
assert.equal(data.articles.length,86);assert.equal(new Set(data.articles.map(a=>a.id)).size,86);
for(const c of data.categories)assert.equal(data.articles.filter(a=>a.category===c.id).length,c.count);
for(const a of data.articles){
 assert(a.title&&a.body&&a.slug);assert(!/<(?:script|iframe|form)\b|\son\w+=/i.test(a.body));
 for(const m of a.body.matchAll(/https:\/\/nickrams3y.github.io\/smi-assets\/support\/media\/([^"\s]+)/g))assert(fs.existsSync(__dirname+'/../media/'+m[1]));
 for(const m of a.body.matchAll(/#article=([^"\s]+)/g))assert(data.articles.some(x=>x.slug===decodeURIComponent(m[1])));
}
assert.equal(rank('CarPlay')[0].id,'108333');assert.equal(rank('no sound')[0].id,'105986');
assert(rank('USB C').some(a=>a.id==='104458'));assert(rank('GPS').some(a=>a.id==='104287'));
assert.equal(rank('zzzznotfound').length,0);assert(rank('CarPlay','26651').every(a=>a.category==='26651'));
console.log('86 articles, category counts, migrated links/media, sanitized markup and search checks passed.');
assert.equal(rank('CarPlay not connecting')[0].id,'108333');
assert.equal(rank('How can I reset my Sync 3 system?')[0].id,'104293');
assert(rank('CarPlay not connecting','26647').every(a=>a.category==='26647'));
assert.equal(rank('CarPlay disconnecting')[0].id,'108333');
assert(context.window.SMI_SUPPORT.search(data.articles,'CarPlay zzzznotfound','').partial);
const related=context.window.SMI_SUPPORT.relatedArticles(data.articles,data.articles.find(a=>a.id==='105986'));
assert(related.some(a=>a.id==='125382'));assert(!related.some(a=>a.id==='104456'));
console.log('Natural-language fallback, category filtering and relevant audio suggestions passed.');

const suggest=(q,c)=>context.window.SMI_SUPPORT.suggest(data.articles,q,c);
assert.equal(suggest('').articles.length,0);assert.equal(suggest('c').articles.length,0);
assert(suggest('carp').articles.some(a=>a.id==='108333'));
assert(suggest('milit').articles.some(a=>a.id==='104455'));
assert(suggest('reset sy').articles.some(a=>a.id==='104293'));
assert.equal(suggest('zzzznotfound').articles.length,0);
assert(suggest('carp','26647').articles.every(a=>a.category==='26647'));
assert(suggest('carplay zzzznotfound').partial);
console.log('Live suggestions: partial words, empty/no matches and category filtering passed.');

// The published warranty intake link is sent privately after troubleshooting.
const articleByID = id => data.articles.find(a => a.id === id);
for (const id of ['104300','104450']) {
  const a = articleByID(id);
  assert.match(a.body, /href="https:\/\/simplymichigan\.co\/contact-us"/);
  assert.doesNotMatch(a.body+' '+a.text+' '+a.excerpt, /520378285|warranty-service-form|warranty\.simplymichigan\.co|place a deposit|refund the deposit/i);
}
assert.match(articleByID('104450').text,/standard Express.*14 days.*courtesy replacement/);
assert.match(articleByID('104450').text,/cover shipping and transaction processing fees/);
for (const id of ['104443','105546'])
  assert.ok(articleByID(id).body.includes('href="https://simplymichigan.co/products/4-to-8-upgrade-kits"'));
for (const a of data.articles)
  assert.doesNotMatch(a.body,/141409261|520378285|\/products\/sync-3-conversion-kits/);
assert.ok(fs.readFileSync(__dirname+'/../../site.js','utf8')
  .includes("resume.href='https://simplymichigan.co/support'"));
console.log('Support article destinations and expired troubleshooting handoff passed.');
