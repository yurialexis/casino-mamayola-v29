const fs=require('fs'),html=fs.readFileSync(__dirname+'/index.html','utf8');
for(const token of ['id=\"undoBtn\"','function saveUndo(label)','function undoLastMove()','undoStack.pop()','saveUndo(\'jugada del contrincante\')','Deshacer jugada'])if(!html.includes(token))throw Error('Missing undo feature: '+token);
const leave=html.match(/function leaveCard\([^\n]*/);if(!leave||!leave[0].includes('saveUndo('))throw Error('Discard action is not undoable');
const bot=html.match(/function botTurn\([\s\S]*?\n}/);if(!bot||!bot[0].includes('saveUndo('))throw Error('Opponent action is not undoable');
console.log('PASS: undo stack records human and opponent stages, including discards.');
