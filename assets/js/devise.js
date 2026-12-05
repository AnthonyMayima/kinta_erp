'use strict';
/* ════════════════════════════════════════════
   FRANÇAIS & FRANC CFA (XAF)
   Kinta fonctionne en français pour le marché de Brazzaville
   (République du Congo). Les montants sont stockés et affichés
   en francs CFA, sans décimales.
════════════════════════════════════════════ */
const LOCALE = 'fr-FR';
document.documentElement.lang = 'fr';

const DEVISE = {code:'XAF', sym:'FCFA', dec:0};
const curSym = () => DEVISE.sym;
// Le symbole FCFA s'écrit après le montant : 15 000 FCFA.
const curBefore = () => false;
// Les montants sont arrondis au franc près.
const roundMoney = n => Math.round(Number(n)||0);
// Les montants saisis et stockés sont déjà en FCFA : aucune conversion.
const fromBase = n => Number(n)||0;
const toBase = v => roundMoney(v);
// Raccourci pour les montants des données de démonstration.
const R = toBase;
// Valeur à placer dans un champ de saisie.
const toInput = n => String(roundMoney(n));
// Montant sans symbole : 15 000
function amt(n){return roundMoney(n).toLocaleString(LOCALE,{maximumFractionDigits:0}).replace(/[  ]/g,' ');}
// Un montant qui ne dépasse une limite qu'à cause d'un arrondi est ramené à la limite.
const capTo = (value,max) => value>max&&amt(value)===amt(max)?max:value;
// Montant avec symbole : 15 000 FCFA · -2 500 FCFA
function money(n){
  const v=roundMoney(n);
  return (v<0?'-':'')+amt(Math.abs(v))+' FCFA';
}
// Champs de saisie de montants : arrondis au franc près par gv().
const MONEY_INPUTS = new Set(['c-credit','cash-counted','cash-opening-fund','ce-credit','ce-solde','client-payment-amount','dep-mont','ecr-montant','emp-sal','mv-mont','pay-ach-montant','pos-recu','prod-pa','prod-pv','rec-frais','rec-paye']);
function isMoneyInput(id){
  if(id==='pos-remise-val'){const t=document.getElementById('pos-remise-type');return !!t&&t.value!=='pct';}
  return MONEY_INPUTS.has(id);
}

/* Les textes de l'application sont écrits directement en français :
   tr() et trHTML() renvoient le texte tel quel. */
const tr = text => text;
const trHTML = html => html;

/* Les noms de produits restent tels qu'ils ont été saisis. */
const migrateProductNames = () => false;
const invalidateProductNames = () => {};
