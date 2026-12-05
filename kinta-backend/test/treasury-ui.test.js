const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.resolve(__dirname,'../../assets/js/app.js'),'utf8');
function extract(name){const start=source.indexOf('function '+name+'(');assert.ok(start>=0);const end=source.indexOf('\n}',start)+2;return source.slice(start,end);}

test('affiche les dépenses et attribue chaque vente à son caissier enregistré',()=>{
  let rendered;
  const context=vm.createContext({db:{depenses:[{date:'2026-10-04',lib:'Loyer',cat:'Charges',montant:250,mode:'Espèces'}],factures:[{date:'2026-10-04',num:'TK-1',caissier:'Caisse secondaire',montant:1000,statut:'Payée'}]},fmt:String,money:String,amt:String,esc:String,fmtDate:String,icon:String,sg:()=>{},setTimeout:()=>{},renderPaginatedTable:(id,rows)=>{rendered={id,rows};}});
  vm.runInContext(extract('renderDep')+';renderDep()',context);
  assert.equal(rendered.id,'t-dep');assert.match(rendered.rows[0],/Loyer/);
  vm.runInContext(extract('renderVentes')+';renderVentes()',context);
  assert.match(rendered.rows[0],/Caisse secondaire/);
});

test('historique des comptes : transferts et export Excel coloré',async()=>{
  let blob,filename;
  const mouvements=[{date:'2026-10-04',lib:'Vente',type:'in',montant:1000,mode:'Espèces'},{date:'2026-10-04',lib:'Dépôt',type:'transfer',montant:400,sourceAccount:'caisse',destinationAccount:'banque'},{date:'2026-10-04',lib:'Frais & banque',type:'out',montant:50,mode:'Virement'}];
  const context=vm.createContext({db:{mouvements},Blob,URL:{createObjectURL:b=>{blob=b;return 'blob:test';},revokeObjectURL:()=>{}},document:{createElement:()=>({click(){filename=this.download;}})},today:()=> '2026-10-04',setTimeout:()=>{},tr:String,curSym:()=>'R',toInput:String});
  const start=source.indexOf('function treasuryAccountFromMode('),end=source.indexOf('function openTreasuryOptions(',start);
  vm.runInContext(source.slice(start,end)+extract('accountTransactions')+extract('downloadTreasuryExcel'),context);
  const bank=vm.runInContext("accountTransactions('banque')",context);
  assert.equal(bank.length,2);assert.equal(bank[0].type,'in');assert.equal(bank[1].type,'out');
  assert.equal(vm.runInContext('treasuryBalances().banque',context),350);
  assert.equal(vm.runInContext('treasuryBalances().caisse',context),600);
  assert.equal(vm.runInContext("accountTransactions('mobile').length",context),0);
  vm.runInContext('downloadTreasuryExcel()',context);
  const xml=await blob.text();
  assert.match(xml,/<Style ss:ID="in"><Font ss:Color="#16A34A"/);
  assert.match(xml,/<Style ss:ID="out"><Font ss:Color="#EF4444"/);
  assert.match(xml,/<Cell ss:StyleID="out"><Data ss:Type="String">Sortie/);
  assert.match(xml,/Frais &amp; banque/);assert.equal(filename,'kinta-tresorerie-2026-10-04.xml');
});
