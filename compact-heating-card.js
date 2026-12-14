class CompactHeatingCard extends HTMLElement {
  setConfig(c) {
    if (!c.entity) throw Error('Wymagana encja climate');
    this.c = {trend_minutes:15, trend_threshold:0.1, ...c};
    if (!this.shadowRoot) this.attachShadow({mode:'open'});
    this.historyAt=0; this.base=null; this.etaBase=null; this.render();
  }
  set hass(h) { this.h=h; this.update(); this.history(); }
  getCardSize(){return 2;}
  getGridOptions(){return {columns:12,rows:2,min_columns:6,min_rows:2};}
  connectedCallback(){this.clock=setInterval(()=>{this.update();this.history();},1000);}
  disconnectedCallback(){clearInterval(this.clock);}
  state(id){return this.h?.states[id];}
  num(v){return v===null||v===undefined||v===''?NaN:Number(v);}
  current(){return this.num(this.c.temperature_entity?this.state(this.c.temperature_entity)?.state:this.state(this.c.entity)?.attributes.current_temperature);}
  async history(){
    if(!this.h||!this.c||Date.now()-this.historyAt<60000)return;
    this.historyAt=Date.now(); const c=this.c,id=c.temperature_entity||c.entity,now=Date.now();
    const start=new Date(now-Math.max(60,c.trend_minutes)*60000).toISOString();
    try {
      const r=await this.h.callApi('GET',`history/period/${start}?filter_entity_id=${encodeURIComponent(id)}`);
      if(this.c!==c)return;
      const points=(r?.[0]||[]).map(p=>({t:Date.parse(p.last_updated||p.last_changed),v:this.num(c.temperature_entity?p.state:p.attributes?.current_temperature)})).filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.v)).sort((a,b)=>a.t-b.t);
      const baseline=minutes=>{const target=now-minutes*60000;const p=points.filter(p=>p.t<=target+60000).at(-1);return p&&p.t>=target-120000?p.v:null;};
      this.base=baseline(c.trend_minutes);this.etaBase=baseline(60);
    } catch {this.base=null;this.etaBase=null;} this.update();
  }
  eta(cur,set){
    if(!Number.isFinite(cur)||!Number.isFinite(set))return '';
    if(Math.abs(set-cur)<=0.1000001)return 'Osiągnięto cel';
    if(this.etaBase===null||!Number.isFinite(this.etaBase))return '';
    const rate=cur-this.etaBase;
    if(Math.abs(rate)<0.0999999)return 'Temp. stabilna';
    if(rate*(set-cur)<=0)return 'Oddala się od celu';
    const minutes=Math.abs((set-cur)/rate)*60;
    if(minutes>1440)return '>24 h do '+set.toFixed(1)+'°';
    const rounded=Math.max(5,Math.round(minutes/5)*5),h=Math.floor(rounded/60),m=rounded%60;
    return '~'+(h?h+' h':'')+(h&&m?' ':'')+(m?m+' min':'')+' do '+set.toFixed(1)+'°';
  }
  async change(dir){const a=this.state(this.c.entity)?.attributes;if(!a)return;const t=this.num(a.temperature);if(!Number.isFinite(t))return;const step=this.c.step||a.target_temp_step||0.5;const v=Math.max(a.min_temp??5,Math.min(a.max_temp??35,Math.round((t+dir*step)*100)/100));try{await this.h.callService('climate','set_temperature',{entity_id:this.c.entity,temperature:v});}catch(e){this.error(e);}}
  async boost(){const id=this.c.boost_entity;if(!id)return;const d=id.split('.')[0];const service=this.c.boost_service||(d==='input_button'||d==='button'?'press':d==='script'?'turn_on':d==='automation'?'trigger':null);if(!service)return;try{await this.h.callService(d,service,{entity_id:id,...this.c.boost_service_data});}catch(e){this.error(e);}}
  error(e){this.shadowRoot.querySelector('.status').textContent='Błąd';console.error('Compact Heating Card',e);}
  render(){this.shadowRoot.innerHTML=`<style>
  :host{display:block;height:100%;} ha-card{box-sizing:border-box;height:100%;min-height:108px;padding:10px 12px;border:1px solid var(--accent,var(--divider-color));border-radius:16px;display:flex;flex-direction:column;justify-content:space-between;gap:8px;color:var(--primary-text-color);background:var(--ha-card-background,var(--card-background-color));} .head,.body,.name,.status,.currentline{display:flex;align-items:center;} .head{justify-content:space-between;gap:6px}.name{gap:7px;font-size:17px;font-weight:650;min-width:0}.name span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.status{gap:4px;font-size:12px;white-space:nowrap;color:var(--secondary-text-color)} .status.on{color:#f59e0b}.status.missing{color:#ef4444} ha-card.off{--accent:var(--secondary-text-color)!important;} ha-card.off .body{opacity:.65}.body{display:grid;grid-template-columns:minmax(0,1fr) 32px minmax(0,1fr) 32px 57px;gap:5px}.label{font-size:11px;color:var(--secondary-text-color)} .value{font-size:clamp(17px,5.5vw,25px);font-weight:650;white-space:nowrap;line-height:1.2;font-variant-numeric:tabular-nums}.currentline{gap:2px}.trend{font-size:16px;font-weight:bold}.target{text-align:center;border:1px solid var(--divider-color);border-radius:9px;padding:4px 0;color:var(--primary-text-color);background:color-mix(in srgb,var(--primary-text-color) 4%,transparent)} button{font:inherit;cursor:pointer;border:0;border-radius:9px;color:var(--primary-text-color);background:color-mix(in srgb,var(--primary-text-color) 9%,transparent);min-height:42px;padding:0;display:flex;align-items:center;justify-content:center} button:disabled{opacity:.35;cursor:default} .arrow{color:var(--primary-text-color)} .actual{color:var(--accent)} .eta{font-size:10px;color:var(--secondary-text-color);line-height:1.15;overflow-wrap:anywhere;min-height:12px} .boost{flex-direction:column;font-size:10px;font-weight:700;gap:1px}.boost.active{color:#f59e0b;background:color-mix(in srgb,#f59e0b 17%,transparent)} ha-icon{--mdc-icon-size:21px}.arrow ha-icon{--mdc-icon-size:25px}.boost ha-icon{--mdc-icon-size:18px} @media(max-width:360px){ha-card{padding:8px}.body{gap:3px;grid-template-columns:minmax(0,1fr) 28px minmax(0,1fr) 28px 50px}.value{font-size:19px}}
  </style><ha-card><div class="head"><div class="name"><ha-icon class="roomicon"></ha-icon><span></span></div><div class="status"><ha-icon icon="mdi:fire"></ha-icon><span></span></div></div><div class="body"><div><div class="label">Aktualna</div><div class="currentline"><span class="value actual"></span><span class="trend"></span></div><div class="eta"></div></div><button class="arrow minus" aria-label="Zmniejsz temperaturę"><ha-icon icon="mdi:chevron-left"></ha-icon></button><div class="target"><div class="label">Zadana</div><div class="value set"></div></div><button class="arrow plus" aria-label="Zwiększ temperaturę"><ha-icon icon="mdi:chevron-right"></ha-icon></button><button class="boost" aria-label="Dodaj Boost"><ha-icon icon="mdi:lightning-bolt"></ha-icon><span>BOOST</span></button></div></ha-card>`;
    const q=s=>this.shadowRoot.querySelector(s);q('.minus').onclick=()=>this.change(-1);q('.plus').onclick=()=>this.change(1);q('.boost').onclick=()=>this.boost();this.update();}
  update(){if(!this.h||!this.c||!this.shadowRoot)return;const q=s=>this.shadowRoot.querySelector(s);const c=this.c,s=this.state(c.entity),a=s?.attributes||{},cur=this.current(),set=this.num(a.temperature);const valid=Number.isFinite(cur)&&Number.isFinite(set);const delta=valid?cur-set:0;const mix=Math.min(1,Math.abs(delta)/2);const neutral='var(--secondary-text-color)';const accent=Math.abs(delta)<0.05?neutral:delta<0?`color-mix(in srgb, #2585ef ${Math.round(mix*100)}%, ${neutral})`:delta<=0.5?`color-mix(in srgb, #f59e0b ${Math.round(delta/0.5*100)}%, ${neutral})`:`color-mix(in srgb, #ef4444 ${Math.round(Math.min(1,(delta-0.5)/0.8)*100)}%, #f59e0b)`;q('ha-card').style.setProperty('--accent',accent);q('.name span').textContent=c.name||a.friendly_name||c.entity;q('.roomicon').setAttribute('icon',c.icon||'mdi:thermostat');q('.actual').textContent=Number.isFinite(cur)?cur.toFixed(1)+'°':'—';q('.set').textContent=Number.isFinite(set)?set.toFixed(1)+'°':'—';q('.eta').textContent=this.eta(cur,set);const hs=c.heating_entity?this.state(c.heating_entity)?.state:a.hvac_action;const timerState=this.state(c.timer_entity)?.state;const boosting=timerState==='active';const missing=!s||['unknown','unavailable'].includes(s.state)||(c.heating_entity&&(!hs||['unknown','unavailable'].includes(hs)))||(c.timer_entity&&(!timerState||['unknown','unavailable'].includes(timerState)));const on=c.heating_entity?hs==='on':hs==='heating';const off=!on&&!boosting&&(s?.state==='off'||a.hvac_action==='off');const status=missing?'Brak danych':boosting?'BOOST':on?'Grzanie':off?'Wyłączono':'Czuwanie';q('.status').classList.toggle('on',!missing&&(on||boosting));q('.status').classList.toggle('missing',!!missing);q('ha-card').classList.toggle('off',!missing&&off);q('.status ha-icon').setAttribute('icon',missing?'mdi:alert-outline':boosting?'mdi:lightning-bolt':off?'mdi:power':'mdi:fire');q('.status span').textContent=status;const trend=q('.trend');const diff=cur-this.base;const threshold=c.trend_threshold;trend.textContent=c.show_trend===false||this.base===null||!Number.isFinite(diff)?'':diff>=threshold-1e-8?'↗':diff<=-threshold+1e-8?'↘':'→';trend.style.color=trend.textContent==='↗'?'#ef4444':trend.textContent==='↘'?'#3285ff':neutral;trend.title=`Trend ${c.trend_minutes} min`;const timer=this.state(c.timer_entity);const active=timer?.state==='active'||timer?.state==='paused';let seconds=0;if(active){const end=Date.parse(timer.attributes.finishes_at);if(timer.state==='active'&&Number.isFinite(end))seconds=Math.max(0,Math.ceil((end-Date.now())/1000));else seconds=String(timer.attributes.remaining||'0:0:0').split(':').reduce((n,x)=>n*60+Number(x),0);}q('.boost').classList.toggle('active',active);q('.boost span').textContent=active?`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`:'BOOST';q('.boost').disabled=!c.boost_entity||!this.state(c.boost_entity)||['unknown','unavailable'].includes(this.state(c.boost_entity)?.state);q('.minus').disabled=q('.plus').disabled=!Number.isFinite(set)||['unknown','unavailable'].includes(s?.state);}
}
if(!customElements.get('compact-heating-card'))customElements.define('compact-heating-card',CompactHeatingCard);
window.customCards=window.customCards||[];window.customCards.push({type:'compact-heating-card',name:'Compact Heating Card',description:'Kompaktowy termostat z Boost i trendem temperatury'});
