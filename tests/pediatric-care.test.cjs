const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
function loader(){const cache=new Map();function load(relative){const filename=path.resolve(__dirname,'..',relative);if(cache.has(filename))return cache.get(filename).exports;const mod=new Module(filename,module);mod.filename=filename;mod.paths=Module._nodeModulePaths(path.dirname(filename));cache.set(filename,mod);const original=mod.require.bind(mod);mod.require=request=>{if(request.startsWith('.')){const file=path.resolve(path.dirname(filename),request)+'.ts';if(fs.existsSync(file))return load(path.relative(path.resolve(__dirname,'..'),file));}return original(request);};mod._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,filename);return mod.exports;}return load;}
const load=loader(),care=load('services/pediatricCare.ts'),meds=load('services/treatments.ts'),summary=load('services/consultationSummary.ts'),catalog=load('services/productCatalog.ts');
const dt=(year,month,day,hour=0)=>new Date(year,month-1,day,hour).getTime();
test('bottle guidance uses age at the recorded date, including month ends and leap birthdays',()=>{
 const birth=dt(2024,2,29);assert.equal(care.ageMonthsAt(birth,dt(2025,2,28)),12);
 assert.ok(care.bottleCare('cow',dt(2025,11,1),dt(2026,10,31)));assert.equal(care.bottleCare('cow',dt(2025,11,1),dt(2026,11,1)),null);
 assert.ok(care.bottleCare('water',dt(2026,5,1),dt(2026,10,31)));assert.equal(care.bottleCare('water',dt(2026,5,1),dt(2026,11,1)),null);
 assert.ok(care.bottleCare('water',undefined,NaN));assert.equal(care.bottleCare('formula',undefined,NaN),null);assert.match(care.bottleCare('mixed',undefined,NaN).text,/por separado/);
});
test('stool guidance distinguishes black meconium context, pale stools and green without diagnosing',()=>{
 assert.match(care.stoolCare('black').text,/meconio/);assert.match(care.stoolCare('white').text,/hoy/);assert.match(care.stoolCare('red').text,/sangrado/);assert.match(care.stoolCare('green').text,/no confirma/);assert.equal(care.stoolCare(null),null);
});
test('same-named treatments never associate records by name, and duplicate checks exclude only the edited ID',()=>{
 const logs=[{id:'one',treatmentId:'a',medName:'Nombre',timestamp:100000},{id:'two',treatmentId:'b',medName:'Nombre',timestamp:100100},{medName:'Nombre',timestamp:100200}];
 assert.deepEqual(meds.treatmentEntries(logs,'a'),[logs[0]]);assert.deepEqual(meds.treatmentEntries(logs,'b'),[logs[1]]);
 assert.equal(meds.possibleDuplicate(logs,'a',100050),true);assert.equal(meds.possibleDuplicate(logs,'a',100050,'one'),false);assert.equal(meds.possibleDuplicate(logs,'c',100050),false);
 assert.equal(meds.possibleDuplicate([{treatmentId:'a',timestamp:1}],'a',1),true);
});
test('old treatment configurations survive while invalid new fields are rejected',()=>{
 const old={id:'a',name:'Anotado',dose:'',notify:false,color:'old',frequency:'8h'};
 assert.deepEqual(meds.parseTreatments(JSON.stringify([old])),[old]);const ended={...old,endsOn:'2026-11-01'};assert.equal(meds.treatmentInactive(ended,'2026-11-01'),false);assert.equal(meds.treatmentInactive(ended,'2026-11-02'),true);assert.equal(meds.treatmentInactive({...old,paused:true},'2026-11-01'),true);
 for(const extra of [{endsOn:'2026-02-30'},{paused:'yes'},{concentration:12}])assert.throws(()=>meds.parseTreatments(JSON.stringify([{...old,...extra}])));
});
test('premature profiles keep raw measurements without term comparison and optional fields round-trip',()=>{
 assert.equal(care.referenceAllowed({gender:'girl',bornPreterm:true}),false);assert.equal(care.referenceAllowed({gender:'unknown'}),false);assert.equal(care.referenceAllowed({gender:'girl'}),true);
 const profile=load('services/profileEntry.ts').profileEntry('Vega','2026-01-01','girl',dt(2026,11,1),{bornPreterm:true,gestationalWeeks:'32'});
 const family=load('services/babyProfiles.ts');assert.equal(family.readFamily(JSON.stringify([{...profile,id:'baby'}]),'baby').babies[0].gestationalWeeks,32);
 assert.throws(()=>family.readFamily(JSON.stringify([{...profile,id:'baby',gestationalWeeks:99}]),null));
 assert.throws(()=>load('services/profileEntry.ts').profileEntry('Vega','2026-01-01','girl',dt(2026,11,1),{bornPreterm:true,gestationalWeeks:'40'}));
 assert.equal(care.growthCautions({weightKg:3500}).length,1);assert.equal(care.growthCautions({weightKg:5.8},{weightKg:5.5}).length,0);assert.equal(care.growthCautions({heightCm:77},{heightCm:50}).length,1);
});
test('water objectives are absent unless explicitly stored, with no hidden default',()=>{
 for(const value of [null,'','bad','-1','Infinity'])assert.equal(care.personalWaterGoal(value),null);assert.equal(care.personalWaterGoal('1800'),1800);
});
test('consultation summary isolates siblings, periods and selected data and labels uncertain time',()=>{
 const baby={id:'a',name:'Luna <3',birthDate:dt(2026,1,1),gender:'girl',bornPreterm:true};
 const data={dw_tool_data_growth:JSON.stringify([{babyId:'a',timestamp:dt(2026,10,1),weightKg:7},{babyId:'b',timestamp:dt(2026,10,1),weightKg:99},{babyId:'a',timestamp:dt(2026,9,1),weightKg:6},{timestamp:dt(2026,10,1),weightKg:80}]),dw_tool_data_solids:JSON.stringify([{babyId:'a',timestamp:dt(2026,10,2),food:'Manzana',reaction:'allergy',observedAt:dt(2026,10,2,14)}]),dw_tool_data_meds:JSON.stringify([{babyId:'a',timestamp:dt(2026,10,2),medName:'NO INCLUIR'}])};
 const lines=summary.consultationLines(key=>data[key]??null,{baby,start:dt(2026,10,1),end:dt(2026,11,1),now:dt(2026,11,1),sections:['growth','solids'],questions:'Pregunta & duda'}).join('\n');
 assert.match(lines,/7 kg/);for(const text of ['99 kg','6 kg','80 kg','NO INCLUIR'])assert.ok(!lines.includes(text));assert.match(lines,/hora sin indicar/);assert.match(lines,/no diagnóstico/);assert.match(lines,/antes de término/);
 const pages=summary.consultationPages(lines.split('\n'));assert.match(pages[0],/Luna &lt;3/);assert.match(pages.join(''),/Pregunta &amp; duda/);assert.ok(!pages.join('').includes('<script>'));
});
test('consultation pagination keeps long notes and fails visibly on corrupt selected records',()=>{
 const text=Array.from({length:300},(_,i)=>'Anotación'+i+' '+ 'W'.repeat(20)).join(' ');const pages=summary.consultationPages([text]);assert.ok(pages.length>2);assert.match(pages.join(''),/Anotación299/);assert.ok(pages.every(page=>page.includes('No es un informe médico')));
 const opts={baby:{id:'a',name:'A',birthDate:dt(2026,1,1),gender:'unknown'},start:dt(2026,1,1),end:dt(2026,11,1),sections:['growth'],questions:'',now:dt(2026,11,1)};assert.throws(()=>summary.consultationLines(()=>'{bad',opts));
});
test('existing catalog searches and affiliate tags remain byte-for-byte unchanged',()=>{
 const products=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../data/products/es.json'),'utf8'));
 for(const product of products){const link=catalog.productLink(product);assert.ok(link,product.name);assert.equal(link.href,product.affiliateLink);assert.equal(new URL(link.href).searchParams.get('tag'),'100bcb-21');assert.equal(link.label,'Ver producto');}
 for(const url of ['javascript:alert(1)','https://amazon.es.evil.test/s','https://user:pass@amazon.es/s','http://www.amazon.es/s'])assert.equal(catalog.productLink({affiliateLink:url}),null);
});
test('catalog filters use stable order and accent-insensitive search; favorites never invent product data',()=>{
 const products=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../data/products/es.json'),'utf8'));
 const options={query:'cojin lactancia',category:'all',onlySaved:false,saved:[]};const found=catalog.filterProducts(products,options);assert.ok(found.length>=2);assert.deepEqual(catalog.filterProducts(products,options).map(p=>p.id),found.map(p=>p.id));
 assert.deepEqual(catalog.filterProducts(products,{query:'',category:'all',onlySaved:true,saved:[17,999999]}).map(p=>p.id),[17]);assert.deepEqual(catalog.readProductFavorites('[17,42]'),[17,42]);for(const text of ['[17,17]','["17"]','{}','[-1]'])assert.throws(()=>catalog.readProductFavorites(text));
});
test('extended health records, premature profiles and saved products survive backup validation',()=>{
 const backup=load('services/backup.ts');const entries={nanapp_babies:JSON.stringify([{id:'a',name:'Luna',birthDate:dt(2026,1,1),gender:'girl',bornPreterm:true,gestationalWeeks:32}]),nanapp_active_baby:'a',nanapp_product_favorites:'[17]',nanapp_treatments_a:JSON.stringify([{id:'x',name:'Pauta',dose:'1',doseUnit:'mL',concentration:'dato del envase',notify:false,color:'blue',paused:true}]),dw_tool_data_meds:JSON.stringify([{id:'m',timestamp:dt(2026,10,1),babyId:'a',medName:'Pauta',treatmentId:'x',dose:'1',doseUnit:'mL'}]),dw_tool_data_solids:JSON.stringify([{timestamp:dt(2026,10,1),babyId:'a',food:'Alimento',reaction:'ok',timeKnown:false,observedAt:dt(2026,10,1,15)}])};assert.deepEqual(backup.validateBackup(backup.createBackup(entries)).entries,entries);
 assert.throws(()=>backup.validateBackup(backup.createBackup({...entries,nanapp_product_favorites:'["bad"]'})));
});


test('catalog sections keep products, toys and library separate, including searches and saved items',()=>{
 const products=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../data/products/es.json'),'utf8'));
 const options={query:'',category:'all',onlySaved:false,saved:[]};
 const groups=['products','toys','books'].map(section=>catalog.filterProducts(products,{...options,section}));
 assert.deepEqual(groups.map(group=>group.length),[73,42,5]);
 assert.equal(new Set(groups.flat().map(product=>product.id)).size,products.length);
 assert.ok(groups[0].every(product=>!['toys','books'].includes(product.category)));
 assert.ok(groups[1].every(product=>product.category==='toys'));
 assert.ok(groups[2].every(product=>product.category==='books'));
 for(const section of ['products','toys','books']){
  const saved=catalog.filterProducts(products,{...options,section,onlySaved:true,saved:[17,104,1204]});
  assert.equal(saved.length,1);assert.ok(saved.every(product=>catalog.inCatalogSection(product,section)));
  assert.ok(catalog.filterProducts(products,{...options,section,query:'libro'}).every(product=>catalog.inCatalogSection(product,section)));
 }
});


test('Hoy is opt-in and combines only the chosen baby and the local day',()=>{
 const today=load('services/todaySummary.ts');assert.equal(today.readTodayEnabled(null),false);assert.equal(today.readTodayEnabled('false'),false);assert.equal(today.readTodayEnabled('true'),true);for(const value of ['1','{}','null','bad'])assert.throws(()=>today.readTodayEnabled(value));
 const now=dt(2026,11,1,14),start=dt(2026,11,1),data={bottle:[{id:'a',babyId:'a',timestamp:dt(2026,11,1,10),amount:120,unit:'ml'},{id:'sibling',babyId:'b',timestamp:dt(2026,11,1,11),amount:99,unit:'ml'},{id:'future',babyId:'a',timestamp:dt(2026,11,1,16),amount:1,unit:'ml'},{id:'old',babyId:'a',timestamp:start-1,amount:2,unit:'ml'},{id:'unassigned',timestamp:dt(2026,11,1,12),amount:3,unit:'ml'}],sleep:[{id:'sleep',babyId:'a',timestamp:start-3600000,endTime:start+3600000,durationMinutes:120,type:'night'}]};
 const sounds=[{id:'sound',babyId:'a',timestamp:start-60000,durationSeconds:120,sound:'RAIN'},{id:'other',babyId:'b',timestamp:start,durationSeconds:120,sound:'RAIN'}];
 const events=today.todayEvents('a',data,sounds,now);assert.equal(events.length,3);assert.equal(events[0].id,'bottle:a');assert.ok(events.some(event=>event.detail==='Continuó hoy · 60 min de este día'));assert.ok(events.some(event=>event.tool==='audio'&&event.timestamp===start&&event.detail==='1 min registrados'));
 assert.deepEqual(today.todayEvents('missing',data,sounds,now),[]);
});

test('voice library validates bounded recordings, selection and survives encrypted-backup validation',()=>{
 const voice=load('services/voiceLibrary.ts'),backup=load('services/backup.ts'),privacy=load('services/dataPrivacy.ts');
 const recording={id:'test-voice',name:'Una voz de prueba',createdAt:1,durationMs:1000,mime:'audio/mp4',data:Buffer.from('synthetic audio payload').toString('base64')};const library={selectedId:recording.id,recordings:[recording]};
 assert.deepEqual(voice.readVoiceLibrary(null),{selectedId:null,recordings:[]});assert.deepEqual(voice.selectedVoice(JSON.stringify(library)),recording);const retried=voice.saveVoiceSnapshot(JSON.stringify(library),recording);assert.equal(retried.recordings.length,1);assert.equal(retried.recordings[0].id,recording.id);
 const entries={nanapp_voice_library:JSON.stringify(library),nanapp_today_enabled:'true'};assert.deepEqual(backup.validateBackup(backup.createBackup(entries)).entries,entries);assert.equal(privacy.familySummary(entries).voices,1);assert.equal(privacy.isFamilyContent('nanapp_voice_library'),true);
 for(const changed of [{...library,selectedId:'missing'},{...library,recordings:[recording,recording]},{...library,recordings:[{...recording,data:'not a valid payload'}]},{...library,recordings:[{...recording,durationMs:99000}]},{...library,recordings:[{...recording,data:'A'.repeat(700000)}]}])assert.throws(()=>backup.validateBackup(backup.createBackup({nanapp_voice_library:JSON.stringify(changed)})));
 assert.throws(()=>backup.validateBackup(backup.createBackup({nanapp_today_enabled:'1'})));
 const large={...recording,data:Buffer.alloc(400000).toString('base64')};assert.equal(voice.readVoiceLibrary(JSON.stringify({selectedId:null,recordings:[large]})).recordings.length,1,'large legal payload does not overflow the validator stack');
});
