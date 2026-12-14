const fs=require("fs");
const source=fs.readFileSync("worker/index.js","utf8");
const join=source.slice(source.indexOf("async join("),source.indexOf("\\n  publicRoom(){"));
const reconnect=join.indexOf("const existing=this.member(session.token)");
const capacity=join.indexOf("if (this.room.members.length>=this.room.players)");
if(reconnect<0||capacity<0||reconnect>capacity) throw new Error("La reconexión debe verificarse antes de rechazar una sala llena.");
if(!join.includes("reconnected:true")) throw new Error("Falta confirmación de reconexión.");
console.log("OK: la reconexión conserva el puesto incluso si la sala está completa.");
