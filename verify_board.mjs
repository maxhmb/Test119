import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import BroadcastView from './src/components/bowling/BroadcastView.jsx';

const settings = { frameNumberSize:12, frameScoreSize:18, borderWidth:2, borderColor:'#1e293b', backgroundColor:'#ffffff',
  textColor:'#1e293b', frameNumberColor:'#ffffff', fontFamily:'Inter', playerNameSize:13, showTotalColumn:true };
const frames = Array.from({length:10}, (_,i) => i < 9 ? ['5','5'] : ['5','5','5']);
const mk = (n) => ({ players:[{ name:n, info:'', wl:'', frames }], scores:[{total:100, frameScores:[]}] });

for (const fmt of ['2v2','3v3','4v4','2v2v2v2']) {
  const players = fmt.split('v').reduce((sum, part) => sum + Number(part), 0);
  const games = Array.from({ length: players }, (_, i) => mk('P' + i));
  try {
    const board = renderToStaticMarkup(React.createElement(BroadcastView, {
      games, matchFormat: fmt, settings, visibleFrames: [0,1,2,3,4,5,6,7,8,9],
      teamNames: [], teamWls: [], teamHandicaps: ['50', ''], upGameIndexes: []
    }));
    const nums = [...board.matchAll(/>(\d{3}\+?)</g)].map(m => m[1]);
    console.log(fmt, '| TOTAL label:', board.includes('>TOTAL<'), '| numbers:', nums.join(','), '| empty 56px boxes:', (board.match(/width:56px;min-width:56px;box-sizing:border-box/g) || []).length);
  } catch (e) {
    console.log(fmt, 'ERR:', e.message);
  }
}
