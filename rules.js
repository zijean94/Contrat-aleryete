/* Règles métier testables, sans dépendance externe. */
(function(root){
 function date(s){return new Date(s+'T12:00:00');}
 function validDate(s){const d=date(s);return /^\d{4}-\d{2}-\d{2}$/.test(s||'')&&!Number.isNaN(d.getTime())&&iso(d)===s;}
 function iso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
 function addMonthsClamped(start,months){const d=date(start), day=d.getDate(), target=d.getMonth()+months; const last=new Date(d.getFullYear(),target+1,0).getDate(); return new Date(d.getFullYear(),target,Math.min(day,last),12);}
 function addYearsClamped(start,years){return addMonthsClamped(start,(+years||0)*12);}
 function calculatedEnd(start,years,months){if(!start||(+years||0)+(+months||0)<=0)return ''; const d=addMonthsClamped(start,(+years||0)*12+(+months||0)); d.setDate(d.getDate()-1); return iso(d);}
 function monthSpan(start,end){const a=date(start),b=date(end); let n=(b.getFullYear()-a.getFullYear())*12+b.getMonth()-a.getMonth(); if(b.getDate()>=a.getDate()-1)n++; return n;}
 function calculatedRetirementDate(birthDate,retirementAge){if(!validDate(birthDate)||!Number.isInteger(+retirementAge)||+retirementAge<1)return '';return iso(addYearsClamped(birthDate,+retirementAge));}
 function daysBetween(from,to){return Math.round((date(to)-date(from))/864e5);}
 function retirementAlertStatus(retirementDate,today){
  if(!validDate(retirementDate))return {key:'incomplete',label:'Date à compléter',days:null,due:[]};
  const now=today&&validDate(today)?today:iso(new Date()); const days=daysBetween(now,retirementDate);
  if(days<0)return {key:'retired',label:'Retraité(e)',days,due:[]};
  if(days===0)return {key:'today',label:'Départ aujourd’hui',days,due:[]};
  const milestones=[['oneYear',12,'Alerte à 1 an'],['sixMonths',6,'Alerte à 6 mois'],['threeMonths',3,'Alerte à 3 mois'],['oneMonth',1,'Alerte à 1 mois']];
  const due=milestones.filter(([,m])=>iso(addMonthsClamped(retirementDate,-m))===now).map(([key,,label])=>({key,label}));
  let key='planned',label='Prévu';
  if(days<=31){key='oneMonth';label='Moins d’un mois';}else if(days<=92){key='threeMonths';label='Moins de 3 mois';}else if(days<=184){key='sixMonths';label='Moins de 6 mois';}else if(days<=366){key='oneYear';label='Moins d’un an';}
  return {key,label,days,due};
 }
 function validate(c){const y=+c.years||0,m=+c.months||0,r=+c.renewals||0, total=y*12+m; if(!c.start||!c.end)return 'Les dates de début et de fin sont obligatoires.'; if(date(c.end)<date(c.start))return 'La date de fin ne peut pas précéder la date de début.'; if(c.birthDate&&!validDate(c.birthDate))return 'Veuillez saisir une date de naissance valide.'; if(!c.birthDate&&(!Number.isInteger(+c.birthYear)||+c.birthYear<1900||+c.birthYear>new Date().getFullYear()))return 'Veuillez saisir une année de naissance valide.'; if(c.retirementAge!==undefined&&c.retirementAge!==''&&(!Number.isInteger(+c.retirementAge)||+c.retirementAge<1||+c.retirementAge>100))return 'Veuillez saisir un âge de retraite valide.'; if(c.type==='Prestation'&&(total>12||monthSpan(c.start,c.end)>12))return 'Une prestation est limitée à 12 mois.'; if(c.type==='Stage'){if(r>1)return 'Un stage ne peut être renouvelé qu’une seule fois.'; if(total!==3*(r+1))return 'Un stage dure 3 mois, ou 6 mois après son unique renouvellement.'; if(monthSpan(c.start,c.end)>3*(r+1))return 'La date de fin dépasse la durée autorisée pour ce stage.';} if(c.type!=='Stage'&&total<1)return 'Indiquez une durée supérieure à zéro.'; return '';}
 const api={calculatedEnd,validate,monthSpan,calculatedRetirementDate,retirementAlertStatus,addMonthsClamped}; if(typeof module!=='undefined')module.exports=api; root.ContractRules=api;
})(typeof window==='undefined'?globalThis:window);
