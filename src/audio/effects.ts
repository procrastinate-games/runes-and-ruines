export class Sound {
 private ctx?:AudioContext;
 enabled=true;
 volume=0.35;

 unlock(){
  this.ctx ??= new AudioContext();
  void this.ctx.resume();
 }

 play(kind:string){if(!this.ctx||!this.enabled)return;const c=this.ctx,t=c.currentTime,o=c.createOscillator(),g=c.createGain();const freq:Record<string,number>={sword:125,bolt:220,spark:650,fire:90,echo:160,heal:440,loot:750,secret:330,step:65,hurt:60};
 o.type=['spark','sword','fire','hurt'].includes(kind)?'sawtooth':'sine';o.frequency.setValueAtTime(freq[kind]??100,t);o.frequency.exponentialRampToValueAtTime((freq[kind]??100)*(kind==='heal'||kind==='secret'?2:0.4),t+0.18);g.gain.setValueAtTime(this.volume*0.13,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.23);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+0.25);}
}
