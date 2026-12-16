import type { Player, PublicCard, RoomState, Auction } from '../../shared/types.js';

type HiddenCard = PublicCard & { score: number };
export const STARTING_BUDGET = 300;
export const MAX_PLAYERS = 6;
export const MIN_PLAYERS = 2;

const DECK: HiddenCard[] = [
  {id:'chai',name:'Cutting chai',category:'Everyday',emoji:'☕',note:'The little break that fixes a long day.',referencePrice:15,openingBid:5,score:52},
  {id:'vada-pav',name:'Vada pav',category:'Street food',emoji:'🥪',note:'One hand, one napkin, zero regrets.',referencePrice:25,openingBid:10,score:86},
  {id:'parle-g',name:'Parle-G',category:'Pantry',emoji:'🍪',note:'The biscuit that has seen every train journey.',referencePrice:10,openingBid:5,score:68},
  {id:'pani-puri',name:'Pani puri',category:'Street food',emoji:'🥣',note:'The last one is always disputed.',referencePrice:40,openingBid:10,score:92},
  {id:'filter-kaapi',name:'Filter kaapi',category:'Everyday',emoji:'☕',note:'Strong, hot, and worth the wait.',referencePrice:25,openingBid:5,score:62},
  {id:'momos',name:'Steamed momos',category:'Street food',emoji:'🥟',note:'The chutney is doing half the work.',referencePrice:80,openingBid:15,score:79},
  {id:'masala-dosa',name:'Masala dosa',category:'Meals',emoji:'🥞',note:'Crisp edges. Extra chutney, please.',referencePrice:90,openingBid:20,score:88},
  {id:'jalebi',name:'Hot jalebi',category:'Sweets',emoji:'🍥',note:'Best eaten before the syrup cools.',referencePrice:35,openingBid:10,score:74},
  {id:'maggi',name:'Midnight Maggi',category:'Everyday',emoji:'🍜',note:'Somehow tastes better after 11 pm.',referencePrice:30,openingBid:10,score:83},
  {id:'biryani',name:'Sunday biryani',category:'Meals',emoji:'🍛',note:'The group order everyone takes seriously.',referencePrice:220,openingBid:35,score:97},
  {id:'pav-bhaji',name:'Pav bhaji',category:'Street food',emoji:'🍲',note:'Extra butter is a reasonable request.',referencePrice:110,openingBid:20,score:89},
  {id:'ice-gola',name:'Kala khatta gola',category:'Treats',emoji:'🍧',note:'Blue tongue, happy afternoon.',referencePrice:40,openingBid:10,score:71},
  {id:'idli',name:'Idli-sambar',category:'Meals',emoji:'🍘',note:'Quietly gets the job done.',referencePrice:50,openingBid:10,score:66},
  {id:'chole-bhature',name:'Chole bhature',category:'Meals',emoji:'🫓',note:'A nap may follow.',referencePrice:100,openingBid:20,score:90},
  {id:'samosa',name:'Two samosas',category:'Snacks',emoji:'🥟',note:'One is never quite enough.',referencePrice:30,openingBid:10,score:76},
  {id:'nimbu-soda',name:'Nimbu soda',category:'Drinks',emoji:'🍋',note:'Sweet, salty, or half-half?',referencePrice:30,openingBid:5,score:60},
  {id:'kulfi',name:'Matka kulfi',category:'Sweets',emoji:'🍦',note:'A proper end to a hot day.',referencePrice:50,openingBid:10,score:78},
  {id:'local-train',name:'Window seat on the local',category:'Little luxuries',emoji:'🚆',note:'A rare win in the daily commute.',referencePrice:0,openingBid:15,score:81},
  {id:'movie-night',name:'Movie night with friends',category:'Plans',emoji:'🎬',note:'Snacks, bad predictions, great company.',referencePrice:350,openingBid:30,score:87},
  {id:'rain-holiday',name:'Unexpected rain holiday',category:'Little luxuries',emoji:'🌧️',note:'The group chat is suddenly alive.',referencePrice:0,openingBid:20,score:95},
  {id:'extra-sleep',name:'One extra hour of sleep',category:'Little luxuries',emoji:'🛌',note:'No alarm. No guilt. Just one more hour.',referencePrice:0,openingBid:15,score:91},
  {id:'last-pizza',name:'The last slice of pizza',category:'Food',emoji:'🍕',note:'Everyone says they are full until this appears.',referencePrice:80,openingBid:15,score:77},
  {id:'rain-cab',name:'A cab arriving in the rain',category:'Little luxuries',emoji:'🚕',note:'The timing could not be better.',referencePrice:180,openingBid:25,score:93},
  {id:'good-wifi',name:'Uninterrupted Wi-Fi',category:'Everyday',emoji:'📶',note:'Especially when the deadline is tonight.',referencePrice:0,openingBid:20,score:84},
  {id:'road-trip',name:'A spontaneous weekend road trip',category:'Plans',emoji:'🚙',note:'The playlist is already sorted.',referencePrice:2500,openingBid:40,score:96},
  {id:'power-bank',name:'A fully charged power bank',category:'Everyday',emoji:'🔋',note:'Found exactly when your phone hits 2%.',referencePrice:900,openingBid:25,score:82},
  {id:'window-seat',name:'Window seat on a long journey',category:'Little luxuries',emoji:'🪟',note:'Headphones on. World outside. Perfect.',referencePrice:0,openingBid:15,score:80}
];
const hiddenDeck = new Map(DECK.map(c=>[c.id,c]));
const roomDecks = new Map<string, HiddenCard[]>();
const publicCard = (c: HiddenCard): PublicCard => ({id:c.id,name:c.name,category:c.category,emoji:c.emoji,note:c.note,referencePrice:c.referencePrice,openingBid:c.openingBid});
export const makeDeck = (count=10): HiddenCard[] => [...DECK].sort(()=>Math.random()-.5).slice(0,count);
export const incrementFor = (bid:number) => bid < 100 ? 5 : 10;
export function createRoom(code:string, hostId:string, name:string): RoomState {
  roomDecks.set(code, makeDeck(10));
  return {code,phase:'lobby',hostId,lot:0,totalLots:10,players:[{id:hostId,name:name.slice(0,18),connected:true,budget:STARTING_BUDGET,cards:[],passed:false,isHost:true}]};
}
export function addPlayer(room:RoomState,id:string,name:string): RoomState {
  if(room.phase!=='lobby') throw new Error('This game has already started.');
  if(room.players.length>=MAX_PLAYERS) throw new Error('This room is full.');
  if(room.players.some(p=>p.id===id)) return room;
  if(room.players.some(p=>p.name.toLowerCase()===name.toLowerCase())) throw new Error('That name is already taken in this room.');
  room.players.push({id,name:name.trim().slice(0,18),connected:true,budget:STARTING_BUDGET,cards:[],passed:false,isHost:false}); return room;
}
export function startGame(room:RoomState, deck=roomDecks.get(room.code) ?? makeDeck(room.totalLots)) {
  if(room.phase!=='lobby') throw new Error('Game has already started.');
  if(room.players.length<MIN_PLAYERS) throw new Error('At least two players are needed.');
  if(room.players.some(p=>!p.connected)) throw new Error('Everyone must be connected to start.');
  room.phase='auction'; room.lot=0; openLot(room,deck[0]);
  return room;
}
function openLot(room:RoomState, card:HiddenCard) {
  const order=room.players.map(p=>p.id); const first=order[room.lot%order.length];
  room.auction={card:publicCard(card),bid:0,leaderId:null,turnId:first,eligibleIds:order,passedIds:[],lot:room.lot+1};
  room.lastEvent=`Lot ${room.lot+1}: ${card.name} is up for bidding.`;
}
function resolveLot(room:RoomState) {
  const a=room.auction!;
  if(a.leaderId){
    const winner=room.players.find(p=>p.id===a.leaderId)!;
    winner.budget-=a.bid; winner.cards.push({...a.card,paid:a.bid});
    room.lastEvent=`${winner.name} won ${a.card.name} for ₹${a.bid}.`;
  } else room.lastEvent=`Nobody took ${a.card.name}. It goes back on the table.`;
  room.auction=undefined;
  if(room.lot+1>=room.totalLots){ finishGame(room); return; }
  const deck=roomDecks.get(room.code);
  if(!deck){ room.phase='finished'; return; }
  room.lot+=1;
  openLot(room,deck[room.lot]);
}
function finishGame(room:RoomState) {
  room.phase='finished'; room.auction=undefined;
  room.results=room.players.map(p=>({playerId:p.id,name:p.name,score:p.cards.reduce((sum,c)=>sum+(hiddenDeck.get(c.id)?.score??0),0),spent:STARTING_BUDGET-p.budget,leftover:p.budget,cards:p.cards.map(c=>({name:c.name,paid:c.paid??0,score:hiddenDeck.get(c.id)?.score??0}))})).sort((a,b)=>b.score-a.score);
  for(const r of room.results){const p=room.players.find(x=>x.id===r.playerId)!;r.cards=p.cards.map(c=>({name:c.name,paid:c.paid??0,score:hiddenDeck.get(c.id)?.score??0}));}
}
export function act(room:RoomState, playerId:string, action:'bid'|'pass', amount?:number) {
  if(room.phase!=='auction'||!room.auction) throw new Error('There is no active auction.');
  if(!['bid','pass'].includes(action)) throw new Error('Unknown auction action.');
  const a=room.auction, player=room.players.find(p=>p.id===playerId);
  if(!player) throw new Error('Player not found.');
  if(a.turnId!==playerId) throw new Error('It is not your turn.');
  if(action==='bid'){
    const min=a.bid===0?a.card.openingBid:a.bid+incrementFor(a.bid);
    if(!Number.isInteger(amount)||amount!<min) throw new Error(`Your bid must be at least ₹${min}.`);
    if(amount!>player.budget) throw new Error('That bid is above your remaining budget.');
    a.bid=amount!;a.leaderId=playerId;room.lastEvent=`${player.name} bids ₹${amount}.`;
  } else {
    if(a.leaderId===playerId) throw new Error('You are currently winning. Raise the bid or wait for the auction to close.');
    a.passedIds.push(playerId);room.lastEvent=`${player.name} passes.`;
  }
  const active=a.eligibleIds.filter(id=>!a.passedIds.includes(id));
  if(active.length===0 || (a.leaderId && active.length===1 && active[0]===a.leaderId)) { resolveLot(room); return; }
  const currentIndex=a.eligibleIds.indexOf(playerId);
  for(let step=1;step<=a.eligibleIds.length;step++){
    const candidate=a.eligibleIds[(currentIndex+step)%a.eligibleIds.length];
    if(!a.passedIds.includes(candidate)){a.turnId=candidate;return;}
  }
  resolveLot(room);
}
export function publicState(room:RoomState):RoomState {
  return structuredClone(room);
}
