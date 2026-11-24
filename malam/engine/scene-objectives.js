// Small game-owned objective ledger. Presentation, dialogue and world effects stay
// with the game; unique gameplay event IDs prevent duplicate pickup progress.
export class SceneObjective {
 constructor({id,total}){
  if(typeof id!=='string'||!id||!Number.isSafeInteger(total)||total<1||total>1000)throw Error('Invalid objective');
  this.id=id;this.total=total;this.state='offered';this.events=new Set();
 }
 accept(){if(this.state!=='offered')return false;this.state='active';return true;}
 record(eventId){
  if(this.state!=='active'||typeof eventId!=='string'||!eventId||this.events.has(eventId))return false;
  this.events.add(eventId);if(this.events.size===this.total)this.state='ready';return true;
 }
 complete(){if(this.state!=='ready')return false;this.state='completed';return true;}
 snapshot(){return {id:this.id,state:this.state,progress:this.events.size,total:this.total};}
}
