import { validateEngineAction, validateBotAction } from "./engine-bridge.js";
export class ROOMS {
  constructor(state, env) {
    this.state = state; this.env = env; this.sessions = new Map();
    this.state.blockConcurrencyWhile(async () => {
      this.room = await this.state.storage.get("room") || null;
    });
  }
  async alarm() {
    if (!this.room || this.room.status !== "playing" || !this.room.turnClock) return;
    const clock = this.room.turnClock;
    if (clock.deadline > Date.now()) { await this.state.storage.setAlarm(clock.deadline); return; }
    if (!clock.botActive) {
      clock.botActive = true;
      clock.expiredAt = Date.now();
      await this.state.storage.put("room", this.room);
      this.broadcast({type:"turn-timeout", seat:clock.seat, botActive:true, turnId:clock.turnId, serverNow:Date.now(), message:"Se agotó el tiempo. El bot continuará temporalmente por este puesto."});
      this.broadcast({type:"turn-clock", ...clock, serverNow:Date.now()});
    }
  }
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/ws") {
      const pair = new WebSocketPair(); const [client, server] = Object.values(pair);
      const seatToken = url.searchParams.get("token") || crypto.randomUUID();
      server.accept(); this.sessions.set(server, {token:seatToken, name:"Invitado"});
      server.addEventListener("message", e => this.message(server, e.data));
      server.addEventListener("close", async () => {
        const s=this.sessions.get(server); this.sessions.delete(server);
        if(s && this.room){ const member=this.member(s.token); if(member){member.online=false; await this.state.storage.put("room",this.room); this.broadcast({type:"room",room:this.publicRoom()});} }
      });
      server.send(JSON.stringify({type:"connected", token:seatToken, room:this.publicRoom()}));
      return new Response(null,{status:101,webSocket:client});
    }
    // Endpoint de consulta sin autenticación: nunca debe exponer el objeto interno
    // (contraseña, tokens, manos privadas ni estado completo). Solo devuelve la
    // proyección pública de la sala, igual que el evento room del WebSocket.
    if (request.method === "GET") return Response.json({ok:true, room:this.publicRoom()});
    return new Response("Not found",{status:404});
  }
  broadcast(data) {
    const payload=JSON.stringify(data);
    for (const ws of this.sessions.keys()) try { ws.send(payload); } catch {}
  }
  async message(ws, raw) {
    let msg; try { msg=JSON.parse(raw); } catch { return; }
    const session=this.sessions.get(ws); if (!session) return;
    if (msg.type==="create") {
      if (this.room) return ws.send(JSON.stringify({type:"error",message:"La sala ya existe."}));
      const count=[2,3,4].includes(Number(msg.players))?Number(msg.players):2;
      this.room={code:String(msg.code||"").toUpperCase(), password:String(msg.password||""), players:count,
        mode:msg.mode||"individual", status:"waiting", host:session.token, members:[], state:null,
        revision:0, actionNo:0, createdAt:Date.now()};
      if (!/^[A-Z0-9]{4,8}$/.test(this.room.code)) { this.room=null; return ws.send(JSON.stringify({type:"error",message:"Código inválido (4 a 8 letras o números)."})); }
      await this.join(ws,session,msg.name||"Anfitrión",msg.password||"");
      await this.state.storage.put("room",this.room);
      this.broadcast({type:"room",room:this.publicRoom()});
    } else if (msg.type==="join") {
      if (!this.room || this.room.code!==String(msg.code||"").toUpperCase()) return ws.send(JSON.stringify({type:"error",message:"No encontramos esa sala."}));
      if (this.room.password!==String(msg.password||"")) return ws.send(JSON.stringify({type:"error",message:"Contraseña incorrecta."}));
      await this.join(ws,session,msg.name||"Invitado",msg.password);
    } else if (msg.type==="chat" || msg.type==="private-chat") {
      if (!this.member(session.token)) return;
      const text=String(msg.text||"").trim().slice(0,500); if(!text) return;
      if(msg.type==="private-chat" && Number.isInteger(Number(msg.toSeat))){
        const targetMember=this.room.members.find(m=>m.seat===Number(msg.toSeat));
        if(!targetMember) return ws.send(JSON.stringify({type:"error",message:"Ese participante ya no está en la sala."}));
        let delivered=false;
        for(const [peer,peerSession] of this.sessions.entries()) if(peerSession.token===targetMember.token){
          peer.send(JSON.stringify({type:"private-chat",from:session.name,text,at:Date.now()})); delivered=true;
        }
        if(!delivered) return ws.send(JSON.stringify({type:"error",message:"El participante está desconectado."}));
        ws.send(JSON.stringify({type:"private-chat",from:"Tú",text,at:Date.now()}));
      } else this.broadcast({type:"chat",from:session.name,text,at:Date.now()});
    } else if (msg.type==="action") {
      const member=this.member(session.token);
      const actionId=String(msg.actionId||"").slice(0,80);
      if (!actionId) return ws.send(JSON.stringify({type:"error",message:"La jugada necesita un identificador único."}));
      // Idempotencia antes de validar el reloj: si el servidor aceptó la jugada
      // pero se perdió el ACK, el reintento debe recibir confirmación aunque
      // el turno ya haya avanzado. Nunca se acepta el mismo ID desde otro puesto.
      const prior=(this.room?.actionHistory||[]).find(a=>a.actionId===actionId);
      if(prior){
        if(!member || prior.seat!==member.seat || prior.actionName!==String(msg.actionName||""))
          return ws.send(JSON.stringify({type:"error",message:"El identificador de jugada ya fue utilizado."}));
        return ws.send(JSON.stringify({type:"action-ack",actionId,duplicate:true,actionNo:prior.actionNo,turnId:prior.turnId}));
      }
      const validation=validateEngineAction(msg,this.room,member,Date.now());
      if(!validation.ok) return ws.send(JSON.stringify({type:"error",message:validation.reason}));
      if (this.room.pendingTurnCommit) return ws.send(JSON.stringify({type:"error",message:"La jugada anterior está esperando que el anfitrión confirme el nuevo estado de la mesa."}));
      if ((this.room.actionHistory||[]).some(a=>a.turnId===this.room.turnClock.turnId && a.turnCommitted!==false))
        return ws.send(JSON.stringify({type:"error",message:"Este turno ya registró una jugada que lo consume. Espera el siguiente turno."}));
      this.room.recentActionIds=this.room.recentActionIds||[];
      // BURLA captura la pareja igual y conserva el turno según las reglas Mamayola.
      // Se registra en el diario, pero no consume la jugada principal del puesto.
      const turnCommitted=String(msg.actionName)!=="claim-soplada";
      const action={type:"action",actionNo:++this.room.actionNo,actionId,turnId:this.room.turnClock.turnId,seat:member.seat,
        actionName:String(msg.actionName),turnCommitted,payload:msg.payload,at:Date.now()};
      this.room.recentActionIds.push(actionId);
      if(this.room.recentActionIds.length>200)this.room.recentActionIds=this.room.recentActionIds.slice(-200);
      // Diario durable de acciones: permite reconstruir la secuencia tras una
      // reconexión sin confiar en el historial local del teléfono.
      this.room.actionHistory=this.room.actionHistory||[];
      this.room.actionHistory.push(action);
      if(this.room.actionHistory.length>200)this.room.actionHistory=this.room.actionHistory.slice(-200);
      // Toda acción que modifica la mesa necesita confirmación de estado.
      // BURLA conserva el turno, pero también debe quedar aplicada y replicada
      // antes de permitir la siguiente acción del mismo jugador.
      this.room.pendingTurnCommit={actionNo:action.actionNo,turnId:action.turnId,seat:action.seat,source:"player",turnCommitted,baseRevision:this.room.revision};
      await this.state.storage.put("room",this.room);
      this.broadcast(action);
      ws.send(JSON.stringify({type:"action-ack",actionId,actionNo:action.actionNo}));
      // Todas las acciones esperan confirmación del estado. El servidor
      // anunciará turn-preserved solo después de persistir la BURLA aplicada.
      this.broadcast({type:"turn-awaiting-state",actionNo:action.actionNo,turnId:action.turnId,seat:action.seat,turnCommitted});
    } else if (msg.type==="bot-action") {
      const actionId=String(msg.actionId||"").slice(0,80);
      if(!actionId) return ws.send(JSON.stringify({type:"error",message:"La jugada del bot necesita un identificador único."}));
      const prior=(this.room?.actionHistory||[]).find(a=>a.actionId===actionId);
      if(prior){
        if(prior.source!=="assistant-bot" || prior.actionName!==String(msg.actionName||""))
          return ws.send(JSON.stringify({type:"error",message:"El identificador de jugada ya fue utilizado."}));
        return ws.send(JSON.stringify({type:"action-ack",actionId,duplicate:true,actionNo:prior.actionNo,turnId:prior.turnId,source:"assistant-bot"}));
      }
      const validation=validateBotAction(msg,this.room,!!(this.room && this.room.host===session.token),Date.now());
      if(!validation.ok) return ws.send(JSON.stringify({type:"error",message:validation.reason}));
      if (this.room.pendingTurnCommit) return ws.send(JSON.stringify({type:"error",message:"La jugada anterior todavía no fue aplicada al estado compartido."}));
      this.room.recentActionIds=this.room.recentActionIds||[];
      if((this.room.actionHistory||[]).some(a=>a.turnId===this.room.turnClock.turnId && a.turnCommitted!==false))
        return ws.send(JSON.stringify({type:"error",message:"El bot ya registró una jugada que consume este turno."}));
      const turnCommitted=String(msg.actionName)!=="claim-soplada";
      const action={type:"action",source:"assistant-bot",actionNo:++this.room.actionNo,actionId,turnId:this.room.turnClock.turnId,seat:this.room.turnClock.seat,actionName:String(msg.actionName),turnCommitted,payload:msg.payload,at:Date.now()};
      this.room.recentActionIds.push(actionId); if(this.room.recentActionIds.length>200)this.room.recentActionIds=this.room.recentActionIds.slice(-200);
      this.room.actionHistory=this.room.actionHistory||[]; this.room.actionHistory.push(action); if(this.room.actionHistory.length>200)this.room.actionHistory=this.room.actionHistory.slice(-200);
      // El bot sigue el mismo ciclo de confirmación. BURLA modifica el estado,
      // aunque no consume el turno ni reinicia el reloj.
      this.room.pendingTurnCommit={actionNo:action.actionNo,turnId:action.turnId,seat:action.seat,source:"assistant-bot",turnCommitted,baseRevision:this.room.revision};
      await this.state.storage.put("room",this.room); this.broadcast(action);
      ws.send(JSON.stringify({type:"action-ack",actionId,actionNo:action.actionNo,source:"assistant-bot"}));
      this.broadcast({type:"turn-awaiting-state",actionNo:action.actionNo,turnId:action.turnId,seat:action.seat,source:"assistant-bot",turnCommitted});
    } else if (msg.type==="commit-action") {
      if (!this.room || this.room.status!=="playing" || this.room.host!==session.token)
        return ws.send(JSON.stringify({type:"error",message:"Solo el anfitrión puede confirmar la aplicación del motor."}));
      const pending=this.room.pendingTurnCommit;
      if (!pending || Number(msg.actionNo)!==pending.actionNo || Number(msg.turnId)!==pending.turnId)
        return ws.send(JSON.stringify({type:"error",message:"La confirmación no coincide con la jugada pendiente."}));
      if (Number(msg.stateRevision)!==Number(this.room.revision) || Number(this.room.revision)<=Number(pending.baseRevision))
        return ws.send(JSON.stringify({type:"error",message:"Primero debe publicarse un estado nuevo posterior a esta jugada y confirmar su revisión."}));
      this.room.pendingTurnCommit=null;
      await this.state.storage.put("room",this.room);
      if (pending.turnCommitted) {
        await this.advanceTurnClock(pending.seat);
      } else {
        // Acción aplicada que conserva el turno (BURLA): mismo puesto,
        // mismo turnId y mismo vencimiento global.
        if (this.room.turnClock) {
          await this.state.storage.setAlarm(this.room.turnClock.deadline);
          this.broadcast({type:"turn-preserved",seat:pending.seat,turnId:pending.turnId,deadline:this.room.turnClock.deadline,reason:"claim-soplada-committed"});
        }
      }
      this.broadcast({type:"action-committed",actionNo:pending.actionNo,turnId:pending.turnId,stateRevision:this.room.revision,turnCommitted:!!pending.turnCommitted});
    } else if (msg.type==="turn-clock") {
      if (!this.room || this.room.status!=="playing" || this.room.host!==session.token) return;
      const seat=Number(msg.seat);
      if (!Number.isInteger(seat) || seat<0 || seat>=this.room.players) return;
      const previous=this.room.turnClock;
      // El primer turno lo anuncia el motor anfitrión. Después, el reloj
      // solo puede avanzar si el turno anterior ya produjo una acción
      // aceptada o venció y quedó bajo control del bot.
      if (previous) {
        return ws.send(JSON.stringify({type:"error",message:"El servidor administra automáticamente los turnos después de cada jugada."}));
      }
      const duration=120000;
      const turnId=(previous?.turnId||0)+1;
      this.room.turnClock={seat,startedAt:Date.now(),deadline:Date.now()+duration,duration,turnId,botActive:false,expiredAt:null};
      await this.state.storage.put("room",this.room);
      await this.state.storage.setAlarm(this.room.turnClock.deadline);
      this.broadcast({type:"turn-clock",...this.room.turnClock,serverNow:Date.now()});
    } else if (msg.type==="start") {
      if (!this.room || this.room.host!==session.token) return;
      if (this.room.members.length!==this.room.players) return ws.send(JSON.stringify({type:"error",message:"Faltan jugadores para completar la sala."}));
      this.room.status="playing"; this.room.actionNo=0; this.room.revision++;
      // El reloj se inicia cuando el motor anuncia el primer turno real.
      this.room.turnClock=null;
      await this.state.storage.deleteAlarm();
      await this.state.storage.put("room",this.room);
      this.broadcast({type:"started",room:this.publicRoom(),revision:this.room.revision});
    } else if (msg.type==="game-state") {
      if (!this.member(session.token) || this.room?.status!=="playing" || this.room.host!==session.token) return;
      // Estado autoritativo provisional: solo el anfitrión puede publicarlo.
      // La revisión esperada evita que una publicación atrasada pise un estado más nuevo.
      const publicState=msg.publicState;
      const privateStates=msg.privateStates;
      if (!publicState || typeof publicState!=="object" || !privateStates || typeof privateStates!=="object")
        return ws.send(JSON.stringify({type:"error",message:"Estado incompleto: se requiere estado público y datos privados por puesto."}));
      const expectedRevision=Number(msg.expectedRevision);
      if (!Number.isInteger(expectedRevision) || expectedRevision!==this.room.revision)
        return ws.send(JSON.stringify({type:"state-rejected",expectedRevision:this.room.revision,receivedRevision:msg.expectedRevision,reason:"La revisión del estado quedó desactualizada."}));
      // Solo se admite el estado inicial antes de cualquier jugada, o el estado
      // que confirma exactamente la acción pendiente. Evita snapshots libres
      // del anfitrión que podrían adelantar/reemplazar la mesa sin jugada válida.
      const pending=this.room.pendingTurnCommit;
      const initialState=!this.room.state && this.room.actionNo===0 && !pending;
      if (!initialState && (!pending || Number(msg.actionNo)!==pending.actionNo || Number(msg.turnId)!==pending.turnId))
        return ws.send(JSON.stringify({type:"state-rejected",expectedActionNo:pending?.actionNo??null,receivedActionNo:msg.actionNo,reason:"El estado debe confirmar la acción pendiente de este turno."}));
      if (pending && Number(msg.actionNo)!==pending.actionNo)
        return ws.send(JSON.stringify({type:"state-rejected",expectedActionNo:pending.actionNo,receivedActionNo:msg.actionNo,reason:"El estado no corresponde a la última jugada aceptada."}));
      for(let seat=0;seat<this.room.players;seat++){
        if(!(String(seat) in privateStates)) return ws.send(JSON.stringify({type:"error",message:"Falta la información privada de un puesto."}));
      }
      const encoded=JSON.stringify({publicState,privateStates});
      if(encoded.length>180000)return ws.send(JSON.stringify({type:"error",message:"El estado de la partida supera el tamaño permitido."}));
      this.room.state={publicState,privateStates}; this.room.revision++;
      await this.state.storage.put("room",this.room);
      ws.send(JSON.stringify({type:"game-state-ack",revision:this.room.revision,actionNo:this.room.actionNo}));
      for(const [peer,peerSession] of this.sessions.entries()){
        const peerMember=this.member(peerSession.token); if(!peerMember)continue;
        const ownPrivate=privateStates[String(peerMember.seat)]??null;
        try{peer.send(JSON.stringify({type:"game-state",state:{publicState,privateState:ownPrivate},revision:this.room.revision,by:session.token}));}catch{}
      }
    } else if (msg.type==="leave") {
      if (this.room) { this.room.members=this.room.members.filter(m=>m.token!==session.token); await this.state.storage.put("room",this.room); this.broadcast({type:"room",room:this.publicRoom()}); }
    }
  }
  async advanceTurnClock(completedSeat) {
    if (!this.room || this.room.status !== "playing") return;
    const nextSeat = (Number(completedSeat) + 1) % this.room.players;
    const previousTurnId = Number(this.room.turnClock?.turnId || 0);
    const now = Date.now();
    this.room.turnClock = {
      seat: nextSeat,
      startedAt: now,
      deadline: now + 120000,
      duration: 120000,
      turnId: previousTurnId + 1,
      botActive: false,
      expiredAt: null
    };
    await this.state.storage.put("room", this.room);
    await this.state.storage.setAlarm(this.room.turnClock.deadline);
    this.broadcast({type:"turn-clock", ...this.room.turnClock, serverNow:now});
  }
  member(token){return this.room?.members?.find(m=>m.token===token);}
  async join(ws,session,name,password) {
    if (!this.room) return;
    session.name=String(name).slice(0,32);
    const existing=this.member(session.token);
    if(existing){ existing.online=true; existing.name=session.name;
      // La reconexión nunca reinicia ni amplía el reloj actual; reconectar nunca reinicia ni amplía el reloj del turno actual.
      // Si el plazo ya venció, el bot conserva el control hasta completar esa jugada;
      // el jugador recupera el control en su siguiente turno.
      const botStillControls=!!(this.room.turnClock?.seat===existing.seat && this.room.turnClock.botActive);
      await this.state.storage.put("room",this.room);
      ws.send(JSON.stringify({type:"joined",seat:existing.seat,room:this.publicRoom(),reconnected:true,botStillControls}));
      if(this.room.turnClock) ws.send(JSON.stringify({type:"turn-clock",...this.room.turnClock,serverNow:Date.now()}));
      if(this.room.status==="playing" && this.room.state){
        const ownPrivate=this.room.state.privateStates?.[String(existing.seat)]??null;
        ws.send(JSON.stringify({type:"game-state",state:{publicState:this.room.state.publicState,privateState:ownPrivate},revision:this.room.revision,recovered:true}));
      }
      if(this.room.status==="playing" && this.room.actionHistory?.length){
        ws.send(JSON.stringify({type:"action-replay",fromActionNo:this.room.actionHistory[0].actionNo,throughActionNo:this.room.actionNo,actions:this.room.actionHistory}));
      }
      this.broadcast({type:"room",room:this.publicRoom()}); return;
    }
    if (this.room.members.length>=this.room.players) return ws.send(JSON.stringify({type:"error",message:"La sala está completa."}));
    const seat=this.room.members.length;
    this.room.members.push({token:session.token,name:session.name,seat,online:true});
    await this.state.storage.put("room",this.room);
    ws.send(JSON.stringify({type:"joined",seat,room:this.publicRoom()}));
    if(this.room.status==="playing" && this.room.state){
      const ownPrivate=this.room.state.privateStates?.[String(seat)]??null;
      ws.send(JSON.stringify({type:"game-state",state:{publicState:this.room.state.publicState,privateState:ownPrivate},revision:this.room.revision,recovered:true}));
    }
    this.broadcast({type:"room",room:this.publicRoom()});
  }
  publicRoom(){
    if(!this.room)return null;
    const room=this.room;
    // Lista blanca deliberada: no propagar por spread propiedades internas que
    // aparezcan en futuras versiones (actionHistory, payloads, tokens, manos,
    // pendingTurnCommit, contraseña o semillas del motor).
    return {
      code:room.code,
      players:room.players,
      mode:room.mode,
      status:room.status,
      revision:room.revision,
      actionNo:room.actionNo,
      createdAt:room.createdAt,
      turnClock:room.turnClock ? { ...room.turnClock } : null,
      hostPresent:!!this.member(room.host),
      members:(room.members||[]).map(({name,seat,online})=>({name,seat,online}))
    };
  }
}
export default {
 async fetch(request,env) {
  const url=new URL(request.url);
  if(url.pathname==="/api/health") return Response.json({ok:true,service:"casino-mamayola-online"});
  if(url.pathname==="/api/room" && request.method==="POST"){
    const body=await request.json(); const id=env.ROOMS.idFromName(String(body.code||"").toUpperCase());
    const stub=env.ROOMS.get(id);
    return stub.fetch(new Request(new URL("/ws",url),{headers:request.headers}));
  }
  if(url.pathname.startsWith("/api/room/")){
    const code=url.pathname.split("/")[3].toUpperCase();
    const id=env.ROOMS.idFromName(code);
    const target=new URL("/ws",url); target.search=url.search;
    return env.ROOMS.get(id).fetch(new Request(target,{headers:request.headers}));
  }
  return env.ASSETS.fetch(request);
 }
};
