import test from 'node:test';
import assert from 'node:assert/strict';
import { act, addPlayer, createRoom, startGame } from './game.js';

test('room requires two players and starts with equal budgets',()=>{
 const r=createRoom('ABCDE','p1','Asha'); assert.throws(()=>startGame(r),/two players/); addPlayer(r,'p2','Kabir'); startGame(r); assert.equal(r.players[0].budget,300);assert.equal(r.players[1].budget,300);assert.equal(r.phase,'auction');
});
test('bids are validated and winner pays the amount',()=>{
 const r=createRoom('BCDEF','p1','Asha');addPlayer(r,'p2','Kabir');startGame(r);const a=r.auction!;const opening=a.card.openingBid;assert.throws(()=>act(r,'p1','bid',opening-5),/at least/);act(r,'p1','bid',opening);assert.equal(r.auction?.leaderId,'p1');act(r,'p2','pass');assert.equal(r.players[0].cards.length,1);assert.equal(r.players[0].budget,300-opening);assert.equal(r.lot,1);assert.ok(r.auction);
});
test('passing cannot win a lot and all passes leave budgets untouched',()=>{
 const r=createRoom('CDEFG','p1','Asha');addPlayer(r,'p2','Kabir');startGame(r);act(r,'p1','pass');act(r,'p2','pass');assert.equal(r.players[0].budget,300);assert.equal(r.players[1].budget,300);assert.equal(r.players[0].cards.length+r.players[1].cards.length,0);assert.equal(r.lot,1);
});
test('a player cannot bid above budget',()=>{
 const r=createRoom('DEFGH','p1','Asha');addPlayer(r,'p2','Kabir');startGame(r);assert.throws(()=>act(r,'p1','bid',305),/above your remaining budget/);
});

test('outbid player gets another turn and can raise or pass',()=>{
 const r=createRoom('EFGHI','p1','Asha');addPlayer(r,'p2','Kabir');startGame(r);const opening=r.auction!.card.openingBid;act(r,'p1','bid',opening);act(r,'p2','bid',opening+5);assert.equal(r.auction?.turnId,'p1');act(r,'p1','pass');assert.equal(r.players[1].cards.length,1);assert.equal(r.players[1].budget,300-opening-5);
});

test('all ten lots finish and reveal scores only at the end',()=>{
 const r=createRoom('FGHIJ','p1','Asha');addPlayer(r,'p2','Kabir');startGame(r);
 for(let i=0;i<10;i++){
   if(r.phase!=='auction')break;
   const a=r.auction!;
   // Pass until the lot closes; nobody can buy these cards in this test.
   while(r.phase==='auction'&&r.auction&&r.auction.lot===i+1){const turn=r.auction.turnId;act(r,turn,'pass');}
 }
 assert.equal(r.phase,'finished');assert.ok(r.results);assert.equal(r.results.length,2);assert.ok(r.results.every(x=>typeof x.score==='number'));
});
