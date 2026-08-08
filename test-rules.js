const assert=require('assert');const r=require('./rules.js');
// Durées de contrats existantes
assert.equal(r.calculatedEnd('2026-01-01',1,0),'2026-12-31');
assert.equal(r.calculatedEnd('2024-01-31',0,1),'2024-02-28');
assert.equal(r.calculatedEnd('2024-02-29',1,0),'2025-02-27');
const base={start:'2026-01-01',end:'2026-12-31',birthYear:1990,years:1,months:0,renewals:0};
assert.equal(r.validate({...base,type:'Prestation'}),'');
assert.match(r.validate({...base,type:'Prestation',years:1,months:1,end:'2027-01-31'}),/12 mois/);
assert.equal(r.validate({...base,type:'Stage',years:0,months:3,end:'2026-03-31'}),'');
assert.match(r.validate({...base,type:'Stage',years:0,months:3,end:'2026-03-31',renewals:2}),/seule fois/);
assert.match(r.validate({...base,type:'Stage',years:0,months:4,end:'2026-04-30'}),/3 mois/);
assert.match(r.validate({...base,type:'CDD',end:'2025-12-31'}),/précéder/);
// Retraites : calcul calendaire, jalons et cas incomplets
assert.equal(r.calculatedRetirementDate('1966-08-07',60),'2026-08-07');
assert.equal(r.calculatedRetirementDate('1964-02-29',60),'2024-02-29');
assert.equal(r.calculatedRetirementDate('1964-02-29',61),'2025-02-28');
assert.equal(r.calculatedRetirementDate('',60),'');
assert.equal(r.calculatedRetirementDate('1964-13-01',60),'');
assert.deepEqual(r.retirementAlertStatus('', '2026-01-01').key,'incomplete');
assert.equal(r.retirementAlertStatus('2026-08-07','2025-08-07').due[0].key,'oneYear');
assert.equal(r.retirementAlertStatus('2026-08-07','2026-02-07').due[0].key,'sixMonths');
assert.equal(r.retirementAlertStatus('2026-08-07','2026-05-07').due[0].key,'threeMonths');
assert.equal(r.retirementAlertStatus('2026-08-07','2026-07-07').due[0].key,'oneMonth');
assert.equal(r.retirementAlertStatus('2026-08-07','2026-08-08').key,'retired');
assert.equal(r.retirementAlertStatus('2026-08-07','2026-08-07').key,'today');
assert.match(r.validate({...base,type:'CDD',birthDate:'1964-02-30'}),/date de naissance/);
assert.match(r.validate({...base,type:'CDD',retirementAge:0}),/âge de retraite/);
console.log('OK: 23 tests de règles métier et retraite passés.');
