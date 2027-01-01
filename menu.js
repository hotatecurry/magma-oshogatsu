// お正月ミニゲーム集の入口とメニュー。ゲームは games.js(work/build.py が包んだ物)を「部屋」に入れて動かし、出る時に部屋ごと捨てる
{
const $ = id => document.getElementById(id), W = 240, H = 360, cv = $('pic'), c = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;   // 動きを減らす設定。画面の揺れだけを止める。札とハンコが落ちるのと、「タップではじめる」の点滅は、この設定でも動かす(本人の iPhone がこの設定)
// 絵馬の並び。won=勝ったか(説明の間は数えない)。game の無い物は、まだ作っていない
const LIST = [{ game: 'mochi', name: '餅つき', won: w => w.__mochi && !w.__mochi.demo && w.__mochi.g && w.__mochi.g.over === 'made' }, { game: 'hane', name: '羽根つき', won: w => w.__hane && !w.__hane.demo && w.__hane.g && w.__hane.g.over === 'win' }, { game: 'matsu', name: '大門松のぼり', won: w => w.__matsu && !w.__matsu.demo && w.__matsu.on && w.__matsu.g.over === 'win' }, { game: 'tako', name: '人間凧', won: w => w.__tako && !w.__tako.demo && w.__tako.on && w.__tako.g.over === 'win' }, { game: 'vs', name: '初喧嘩', won: w => w.__vs && w.__vs.beat() }];   // 最後の初喧嘩は、4本とも済むまで隠しておく
const EMA = i => i > 3 ? [9, 284, 222, 70] : five ? [9 + i % 2 * 114, 82 + (i >> 1) * 100, 108, 96] : [9 + i % 2 * 114, 82 + (i >> 1) * 134, 108, 122], KEY = 'oshogatsu-stamps', PRESS = 26;   // PRESS=メニューに戻ってから、ハンコが落ちるまで
let open = false, room = null, frame = 0, mute = false, busy = false, stamps = {}, fresh = '', downT = 0, shake = 0; try { stamps = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
if (typeof stamps !== 'object') stamps = {};
const TRIAL = false, ready = () => !!stamps.vs || LIST.slice(0, 4).every(q => stamps[q.game]); let five = false, waitT = 0, dropT = 0;   // TRIAL=下に試し用のボタンを出す。本番では false。five=初喧嘩の札が出ている(絵馬4枚は背を低くする) dropT=札が落ちてくる途中(残りのコマ)
const DROP = { all: 118, fall: 40, hit: 74, hop: 92 };   // 札が落ちてくる段取り(始まりからのコマ)。0=絵馬が縮む、影が出る fall=落ち始める hit=地面に着く hop=小さく跳ねて収まる

// オープニング(2026-12-30、本人が選んだ筋)。初めて「タップではじめる」を押した時だけ。大ごとだと思って若手が駆けつけると、マグマは暇だっただけ
const SEEN = 'oshogatsu-seen', IKARI = 'oshogatsu-okoru', OP = { key: SEEN, marks: ['ask', 'turn', 'end'], run: 96, stop: 136, ask: 190, hush: 340, turn: 492, say: 514, stun: 690, dots: 748, end: 860 }; let opT = 0, opAt = 0;   // 段取り(始まりからのコマ)。run=若手が走って来る stop=着いて息を切らす ask=叫ぶ hush=長い間 turn=マグマが振り向く say=ひとこと stun=若手が固まる dots=「...」(本人)。opT=0 は出ていない opAt=前に飛ばした時
const first = k => { try { return !localStorage.getItem(k); } catch { return true; } };
// 若手が怒る芝居(2026-12-30、本人が選んだ筋「ため込んで爆発」)。4本とも済んだ所で1回だけ。終わるとメニューに戻り、初喧嘩の札が落ちてくる
const IK = { key: IKARI, marks: ['yell', 'end'], say: 50, hush: 180, shiver: 300, yell: 400, turn: 470, guard: 560, end: 660 }; let act = OP;   // say=マグマのひとこと hush=黙っている shiver=若手が震え出す yell=叫ぶ turn=マグマが振り向く guard=若手が構える。act=今の芝居
five = ready() && (!!stamps.vs || !first(IKARI));

let side = false, still = false, back = 0; const pile = [];   // side=横持ちの案内が出ている still=ゲームを止めている(縦に戻してからも少しの間) pile=止めている間に溜めた、次のコマ

// ---- 音。準備は1つだけ。最初に触った時に起こし、どのゲームもこれを使う(スマホは、触られるまで音を出さないため)
let ac = null, out = null; const data = {}, bank = {};
const get = (n, left) => fetch(n + '.json').then(r => { if (!r.ok) throw Error(n); return r.json(); }).catch(e => { if (left < 1) throw e; return new Promise(r => setTimeout(r, 600)).then(() => get(n, left - 1)); }), grab = n => data[n] = data[n] || get(n, 4).catch(e => { delete data[n]; throw e; });
function wake(e) { try { if (stale && ac && e && e.isTrusted && !still && !document.hidden && performance.now() - newAt > 3000) renew(); if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.connect(ac.destination); } if (ac.state !== 'running' && !still) ac.resume().catch(() => {}); doubt(); } catch { ac = null; } }
// 裏から戻った後の音(2026-12-31、本人の iPhone で見つかった)。iPhone の Safari では、裏に回って戻ると、動いていると言いながら黙り込み、起こしても直らないことがある。外からは見分けられないので、iPhone では、戻った後の最初の一押しで必ず作り直す。ほかの機械では、押しても音の時計が進まない時だけ、次の一押しで作り直す
const APPLE = /iP(hone|ad|od)/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1; let stale = false, newAt = -1e9, probe = 0;   // stale=次に押された時に作り直す
/** 音の仕組みを作り直す。曲は続きから。押された時に呼ぶ(スマホは、触られた時しか音を起こせない)。古い方は、新しい方を作る前に閉じる(開き直した時と同じ順) */
function renew() {
  const old = ac, was = old.currentTime, b = song.bus; stale = false; newAt = performance.now(); song.bus = null; ac = out = null; try { old.close().catch(() => {}); } catch {}
  ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.connect(ac.destination); if (b) { song.bus = ac.createGain(); song.bus.connect(out); song.t += ac.currentTime - was; } if (room) room.renew(was);
}
/** 押された1秒後に、音の時計が進んでいるかを見る */
function doubt() { if (probe || still) return; const a = ac, t = a.currentTime; probe = setTimeout(() => { probe = 0; if (a === ac && !still && !document.hidden && (a.state !== 'running' || a.currentTime === t)) stale = true; }, 1000); }
for (const k of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(k, wake, { passive: true, capture: true });
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden && APPLE) stale = true; (document.hidden || still ? ac.suspend() : ac.resume()).catch(() => {}); });
/** 音の束から、メニューで使う物だけをほどく(詰め方は mochi-proto の load と同じ)。ふだんは餅つきの束の、琴と効果音 */
function unpack(o, want = /^koto|^fx_(slap|thud|slam)$/) {
  const raw = Uint8Array.from(atob(o.d), q => q.charCodeAt(0)), L = raw[0] << 8 | raw[1], PRE = [[0, 0], [15 / 16, 0], [61 / 32, -15 / 16], [115 / 64, -13 / 16]]; let at = 2 + L;
  for (const h of JSON.parse(new TextDecoder().decode(raw.subarray(2, 2 + L)))) {
    if (!want.test(h.k)) { at += Math.ceil(h.n / 16) * 9; continue; } const b = ac.createBuffer(1, h.n, h.r), d = b.getChannelData(0); let p1 = 0, p2 = 0;
    for (let i = 0; i < h.n; i += 16) { const v = raw[at++], step = 1 << (v >> 4), [p, q] = PRE[v & 3]; for (let j = 0; j < 16; j++) { const w = raw[at + (j >> 1)], s = ((j & 1 ? w : w >> 4) & 15) << 28 >> 28, y = Math.max(-32768, Math.min(32767, Math.round(s * step + p1 * p + p2 * q))); p2 = p1; p1 = y; if (i + j < h.n) d[i + j] = y / 32768; } at += 8; }
    bank[h.k] = b;
  } if (bank.fx_slap) bank.done = true;
}
function play(k, vol = 1, rate = 1, wait = 0) { if (!ac || mute || ac.state !== 'running' || !bank[k]) return; const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = bank[k]; s.playbackRate.value = rate; v.gain.value = vol; s.connect(v); v.connect(out); s.start(ac.currentTime + wait); }
// 曲は「お正月」(滝廉太郎)。餅つきの説明で使っている琴の伴奏つき
let TUNE = null; const KOTO = [52, 59, 64, 69, 76, 81, 88], song = { bus: null, t: 0, i: 0, loops: 0 }; const tune = () => { TUNE = window.OSHO; let t = 0; for (let i = 0; i < TUNE.n.length; i += 3) TUNE.n[i] = t += TUNE.n[i]; };   // 間隔 → 始まりからの時刻(ミリ秒)
function cutSong() { if (!song.bus) return; const b = song.bus; song.bus = null; b.gain.setTargetAtTime(0, ac.currentTime, .04); setTimeout(() => b.disconnect(), 400); }
function tickSong() {
  if (!TUNE || !open || room || busy || !ac || ac.state !== 'running' || !bank.done) return; const now = ac.currentTime;
  if (!song.bus) { song.bus = ac.createGain(); song.bus.connect(out); song.t = now + .08; song.i = 0; } song.bus.gain.value = mute ? 0 : .7;
  if (song.t + TUNE.n[song.i] / 1000 < now - 1) song.t = now - TUNE.n[song.i] / 1000;   // 裏に回っていた間の分は、まとめて鳴らさない
  for (;;) { const when = song.t + TUNE.n[song.i] / 1000; if (when > now + .35) break; const p = TUNE.n[song.i + 1], b = KOTO.reduce((a, k) => Math.abs(k - p) < Math.abs(a - p) ? k : a), s = ac.createBufferSource(), v = ac.createGain(); s.buffer = bank['koto' + b]; s.playbackRate.value = 2 ** ((p - b) / 12); v.gain.value = (TUNE.n[song.i + 2] / 100) ** 1.6; s.connect(v); v.connect(song.bus); s.start(Math.max(now, when)); song.i += 3; if (song.i >= TUNE.n.length) { song.i = 0; song.loops++; song.t += TUNE.len / 1000; } }
}

// ---- 「開始！」。押して始まった所(もう1回も同じ)でゲームを止め、真ん中に字を出し、消えてから動かす。前の4本だけ。初喧嘩は自分の「一本目」「開始！」を出す
const GO = { pop: 7, out: 52, end: 60 }; let hold = 0, re = 0;   // hold=「開始！」が出てからのコマ re=「再開！」が出てからのコマ。0は出ていない
function tickGo() { const s = room.state(); if (!s || s.demo || s.g !== room.g) { if (s && s.demo) room.g = null; go2(); return; } if (++hold > GO.end) go2(); }   // 字の間に「もう1回」なら出し直す。「遊び方」なら引っ込めて、閉じた時に出す
/** 案内の字(「画面を連打！」「押すと上がる」)を飛ばして描かせる。案内は「開始！」が消えてから(本人) */
const GUIDE = { matsu: ['t_hit'], tako: ['t_push', 't_free'] };
function quiet(r, f) { const L = (GUIDE[r.name] || []).map(k => r.win.SPR.at[k]), q = r.root.getElementById('cv').getContext('2d'), old = q.drawImage; if (!L.length) return f(); q.drawImage = function (i, ...a) { if (!L.some(s => [0, 1, 2, 3].every(j => s[j] === a[j]))) old.call(q, i, ...a); }; try { f(); } finally { q.drawImage = old; } }
/** 字を引っ込めて、止めていたゲームを動かす */
function go2() { hold = 0; room.gap = true; room.go.style.display = 'none'; for (const f of pile.splice(0)) requestAnimationFrame(f); }
function drawGo(i = art.start, n = hold) {
  const v = room.go, r = room.root.getElementById('cv').getBoundingClientRect(), q = v.getContext('2d'), z = 1 + (1 - Math.min(1, n / GO.pop)) * 1.2; v.style.cssText = `position:fixed;display:block;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;pointer-events:none;image-rendering:pixelated`;
  q.setTransform(3, 0, 0, 3, 0, 0); q.imageSmoothingEnabled = false; q.clearRect(0, 0, W, H); q.globalAlpha = n > GO.out ? Math.max(0, 1 - (n - GO.out) / (GO.end - GO.out + 1)) : 1; q.drawImage(i, Math.round(W / 2 - i.width * z / 2), Math.round(H / 2 - i.height * z / 2), Math.round(i.width * z), Math.round(i.height * z)); q.globalAlpha = 1;   // 大きい所から縮んで出て、終わりは薄れて消える
}

// ---- 「再開！」(2027-01-01、本人)。「続ける」の後と、横から縦に戻した後。字の間は still のまま(絵も音も止めた所で待つ)。消えた時に拍子木を1つ打って動かす
/** 「再開！」を出す場面か。「開始！」の途中・あそびかた・初喧嘩の選ぶ画面や技表では出さない */
function cue() { if (!room || hold || room.fresh() || !midway()) return false; const s = room.win['__' + room.name], id = k => room.root.getElementById(k); return !s.demo && (room.name !== 'vs' || s.scene === 'play' && s.g.ph === 'fight' && id('waza').hidden && id('menu').hidden); }
/** 止めていたゲームを、字を出してから動かす。字が要らない場面なら、すぐ動かす */
function resume() { $('side').hidden = true; if (halt || side) return; if (cue()) { re = 1; rest = 0; } else go(); }
function unRe() { if (re && room) room.go.style.display = 'none'; re = 0; }
function tickRe() { if (cue() && ++re <= GO.end) return; const a = re > GO.end; go(); if (a && ac) { const t = performance.now(); ac.resume().then(() => { if (performance.now() - t < 200) play('ki', .8); }).catch(() => {}); } }
const HOLDS = ['tako', 'vs'];   // 押し続けて遊ぶゲーム。止まっている間に置いた指がまだ乗っていたら、動き出した時に押したことにする。ほかは、置いた指を数えない
addEventListener('pointermove', e => { const h = room && room.held.get(e.pointerId); if (h) { h.x = e.clientX; h.y = e.clientY; } }, true);
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (room) room.held.delete(e.pointerId); }, true);
function press() { const L = [...room.held]; room.held.clear(); if (HOLDS.includes(room.name) && cue()) for (const [id, h] of L) h.to.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true, cancelable: true, pointerId: id, pointerType: h.type, isPrimary: h.first, button: 0, buttons: 1, clientX: h.x, clientY: h.y })); }

// ---- 終わった後のボタン(2026-12-30、本人)。失敗=「再挑戦」「戻る」、成功=「戻る」だけ。前の4本だけ(初喧嘩は自分で出す)。ゲームが「もう1回」の字(t_again)を描こうとした時を合図にし、字は描かせない
const REST = 18, ARM = 12;   // REST=指が休むのを待つコマ(連打の続きで押させない) ARM=出てから、押せるようになるまで
const over = () => { const s = room && room.state(); return !!s && !!s.on && !s.demo && !!s.g && !!s.g.over; };
function tickAsk() { const a = room.ask; if (!over()) { if (a.t || a.cue) hideAsk(); return; } a.rest++; if (a.cue) a.wait++; if (a.t) a.t++; else if (a.cue && (a.rest > REST || a.wait > 90)) { a.t = 1; a.sel = 0; a.win = LIST.find(q => q.game === room.name).won(room.win); } }
function hideAsk() { const a = room.ask; a.t = a.wait = 0; a.cue = a.down = false; for (const b of a.list) b.style.display = 'none'; }
function drawAsk() {
  const a = room.ask, r = room.root.getElementById('cv').getBoundingClientRect(), z = r.width / W, y = room.name === 'tako' && !a.win ? 118 : 334;   // 人間凧の墜落だけは、地面の人型の穴を隠さないよう、空に出す
  a.list.forEach((b, i) => { const k = i ? 'b_back' : 'b_retry', q = art[k], x = a.win ? W / 2 : W / 2 + (i * 2 - 1) * 54; const s = `all:initial;position:fixed;display:${a.win && !i ? 'none' : 'block'};left:${r.left + (x - q.width / 2) * z}px;top:${r.top + (y - q.height / 2 + (a.press === i ? 1 : 0)) * z}px;width:${q.width * z}px;height:${q.height * z}px;background:url(${window.ART[k]}) 0 0/100% 100%;image-rendering:pixelated;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;border-radius:${5 * z}px;outline:${a.key && (a.win || a.sel === i) ? 3 : 0}px solid #ffd23c`; if (b.look !== s || b.style.display === 'none') b.style.cssText = b.look = s; });
}
/** i=0 再挑戦 1 戻る */
function pick(i) { const a = room && room.ask; if (!a || a.t <= ARM || busy || still || hold || a.win && !i) return; play('fx_slap', .8, 1.1); if (i) leave(); else { hideAsk(); room.root.getElementById('b-again').click(); } }
addEventListener('keydown', e => {
  if (!over() || still || e.ctrlKey || e.metaKey || e.altKey) return; const a = room.ask, on = e.composedPath()[0].tagName === 'BUTTON'; if (!a.t) a.rest = 0; if (on || e.repeat || a.t <= ARM) return; a.key = true;
  if (e.key === 'ArrowLeft') a.sel = 0; else if (e.key === 'ArrowRight') a.sel = 1; else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(a.win ? 1 : a.sel); }
});

// ---- 部屋。ゲームに渡す window や document は、その部屋だけの物。出る時に閉じれば、曲も声も入力も残らない
// 「最初から」のボタンは出さない(本人の決定。誤タップを防ぐため)。元のゲームには残っていて、「再挑戦」がこれを代わりに押す
function enter(name, show = '') {
  const G = window.GAMES[name], host = document.createElement('div'), root = host.attachShadow({ mode: 'open' }), ears = [], eyes = []; let alive = true, bus = null; host.className = 'room'; const plug = () => { bus = ac.createGain(); bus.connect(out); }; if (ac) plug();
  root.innerHTML = `<style>${G.css}\n#b-again${show ? ', #b-help, #b-waza, #b-keys' : ''} { display: none !important; } #bar:not(.debug) { grid-template-columns: none; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); } #bar button:not(.try), #bar .g { font-family: Kanban, "Hiragino Sans", "Yu Gothic", sans-serif; font-weight: 400; font-size: clamp(11.5px, 3.7vw, 16px); } #bar:not(.debug) button { grid-column: auto; } #bar.debug #b-menu { grid-column: 1 / -1; }</style>${G.html}`; const back = document.createElement('button'); back.type = 'button'; back.id = 'b-menu'; back.textContent = 'メニューへ'; back.onclick = askQuit; root.getElementById('bar').prepend(back); document.body.insertBefore(host, $('quit'));   /* 念押しの箱より後ろに置く */
  const listen = t => (k, f, o) => { const g = e => { if (alive && !still && !((hold || over()) && k === 'keydown')) f(e); }; t.addEventListener(k, g, o); ears.push([t, k, g, o]); };
  const shim = () => new Proxy(ac, { get: (t, k) => { if (k === 'destination') return bus; if (k === 'state' && hold) return 'suspended'; const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; } });
  const win = { AudioContext: function () { if (!ac) throw Error('音が使えない'); if (!bus) plug(); return shim(); }, __menuHome: leave, __menuShow: show }, doc = { getElementById: id => root.getElementById(id), querySelectorAll: s => root.querySelectorAll(s), get activeElement() { return root.activeElement; }, createElement: t => document.createElement(t), addEventListener: listen(document), body: G.own ? host : document.body, get hidden() { return document.hidden; } };
  class Eye extends ResizeObserver { constructor(f) { super((...a) => { if (alive) f(...a); }); eyes.push(this); } }
  root.addEventListener('pointerdown', e => { if (!hold && !still && !over() || e.target.closest('button, select, #waza, #menu')) return; e.stopImmediatePropagation(); room.ask.rest = 0; if (still && !e.button) room.held.set(e.pointerId, { to: e.composedPath()[0], x: e.clientX, y: e.clientY, type: e.pointerType, first: e.isPrimary }); }, true);   // 「開始！」の間と、止めている間と、終わった後は、画面を押しても数えない。離した方は必ず渡す
  const go = document.createElement('canvas'); go.width = W * 3; go.height = H * 3; go.style.cssText = 'position:fixed;display:none'; root.append(go); if (ac && !bank.ki) grab('hane').then(o => unpack(o, /^(don|ki)$/)).catch(() => {}); hold = 0; let at = 0, skew = 0;
  const list = ['再挑戦', '戻る'].map((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.style.cssText = 'position:fixed;display:none'; b.setAttribute('aria-label', s); b.addEventListener('pointerdown', () => { const a = room && room.ask; if (a && a.t > ARM) { a.down = true; a.press = i; } }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(k, () => { if (room) room.ask.press = -1; }); b.onclick = e => { if (!room || e.detail && !room.ask.down) return; room.ask.down = false; pick(i); }; root.append(b); return b; });   // 出る前から触っていた指では、押したことにしない
  room = { name, show, win, root, host, go, ask: { list, t: 0, rest: 0, wait: 0, sel: 0, press: -1, cue: false, down: false, key: false, win: false }, g: null, gap: false, held: new Map(), state: () => name === 'vs' ? null : win['__' + name], fresh() { const s = this.state(); return !!s && !!s.g && !!s.on && !s.demo && !s.g.over && s.g !== this.g; }, renew(was) { plug(); const s = win['__' + name]; if (s) s.renew(was); }, free: () => name === 'vs' && !!win.__vs && win.__vs.dev !== 'touch', end() { alive = false; for (const [t, k, g, o] of ears) t.removeEventListener(k, g, o); for (const o of eyes) o.disconnect(); if (bus) { bus.gain.setTargetAtTime(0, ac.currentTime, .03); setTimeout(() => bus.disconnect(), 300); } host.remove(); } };
  G.run(win, doc, listen(window), f => { const h = t => {
    if (!alive) return; if (still || hold) { pile.push(h); return; } const me = room; if (me.gap) { me.gap = false; skew = t - at - 1000 / 60; }   // skew=字を出していた分。ゲームの時計には無かったことにする
    if (me.fresh()) { me.g = me.state().g; hold = 1; quiet(me, () => f(at)); if (bank.ki && bank.don) { play('ki', .9); play('ki', .9, 1, .1); play('don', 1, 1, .2); } else play('fx_slam', .9); return; } at = t - skew; f(at);   // 始まった所。時刻を進めずに1枚だけ描かせて、止める
  }; requestAnimationFrame(h); }, () => grab(name).then(o => ({ json: () => o })), Eye);
  if (name !== 'vs') { const p = win.SPR.at.t_again; Object.defineProperty(win.SPR.at, 't_again', { get() { if (room && room.win === win && over()) room.ask.cue = true; return [p[0], p[1], p[2], p[3], 9999, 9999]; } }); }   // 「もう1回」の字は、画面の外へ描かせる
  dispatchEvent(new Event('touchend'));   // ゲームの音を起こす(音の準備はもう済んでいるので、題名からすぐ鳴る)
  const m = root.getElementById('b-mute'); if (mute) m.click(); m.addEventListener('click', () => { mute = m.textContent !== '音を消す'; });
}
/** 幕を下ろし、暗い間に f をして、上げる。その間の指は受けない */
function curtain(f) { if (busy) return; busy = true; cutSong(); $('veil').classList.add('on'); setTimeout(() => { try { f(); } finally { setTimeout(() => { $('veil').classList.remove('on'); busy = false; }, 120); } }, 200); }
// ゲーム本体(games.js)は重いので、題名を出してから裏で読む。読み終わる前に絵馬を押されたら、待たせてから入る
let ready2 = false, loading = false, want = null; const wait = s => { $('boot').textContent = s; $('boot').hidden = !s; };
function heavy() {
  if (ready2 || loading) return; loading = true;
  window.bring('games.js?v=1e4fb1de').then(() => { tune(); ready2 = true; loading = false; const f = want; want = null; if (f) { wait(''); busy = false; f(); } ['mochi', 'hane', 'matsu', 'tako', 'vs'].reduce((p, n) => p.then(() => grab(n)).catch(() => {}), Promise.resolve()); },
    () => { loading = false; if (!want) return; want = null; busy = false; wait('うまく よみこめなかった\nタップで もどる'); $('boot').onclick = () => { $('boot').onclick = null; wait(''); }; });
}
/** ゲーム本体が要ることをする。まだ読めていなければ、待たせてから */
function need(f) { want = f; busy = true; wait('よみこみ中…'); heavy(); }
function choose(i) { const q = LIST[i]; if (!open || room || busy || i > 3 && (!five || dropT)) return; if (!q.game) { play('fx_thud', .5, 1.4); return; } if (!ready2) return need(() => choose(i)); mum(); play('fx_slap', .8, 1.1); curtain(() => { $('menu').hidden = true; fresh = ''; downT = 0; enter(q.game); }); }
function leave() { if (!room || busy) return; curtain(() => { room.end(); room = null; hold = re = 0; pile.length = 0; if (halt) { halt = false; if (!side) go(); } $('menu').hidden = false; downT = fresh ? PRESS : 0; fit(); label(); }); }
// ---- 遊んでいる途中で「メニューへ」を押した時の念押し(2027-01-01、本人の案。誤タップで終わらせないため)。始まる前と、終わった後は、聞かずに戻る。出ている間は、横持ちの時と同じに、ゲームも音も止める
const REFUGE = 500, CALM = 350, SETTLE = 400; let halt = false, quitAt = 0, tapAt = 0, calmTap = false;   // halt=念押しが出ている間と、「続ける」の後に動き出すまで REFUGE=「再開！」を出さない場面で、「続ける」から動き出すまで SETTLE=縦に戻してから「再開！」を出すまで CALM=これだけ指が休んでから押した時だけ効く(連打の続きで押させない)
/** 遊んでいる途中か。あそびかたを途中で開いた時は、閉じた後の続きで見る */
function midway() {
  const s = room.win['__' + room.name]; if (!s || room.show) return false; const d = s.demo; if (room.name === 'vs') { if (d) return !!d.back && d.back.scene !== 'title' && !d.back.g.over; return s.scene !== 'title' && !s.ask.length && !(s.scene === 'play' && s.g.over && s.g.over !== 'win'); }
  return d ? !!d.back && !d.back.g.over : !!s.on && !!s.g && !s.g.over;
}
function askQuit(e, n = 0) {
  if (!room || busy || still && !re || !$('quit').hidden) return; if (e && e.detail) e.currentTarget.blur(); const s = room.win.__vs; if (s && s.scene === 'play' && s.g.over && !s.g.overT && n < 6) { requestAnimationFrame(() => askQuit(null, n + 1)); return; } watch(); if (!midway()) return leave(); unRe(); room.held.clear();
  dispatchEvent(new Event('blur')); still = halt = true; if (ac) ac.suspend().catch(() => {}); quitZ(); $('quit').hidden = false; room.host.inert = true; quitAt = tapAt = performance.now(); calmTap = false; $('cont').focus({ preventScroll: true });   // 初喧嘩は、勝ちが決まった次のコマで「使えるようになった」を覚えるので、そこまで進めてから止める watch=勝ったちょうどそのコマに押されても、記録を落とさない blur=押している指を、ゲームに離させる
}
const quitZ = () => $('quit').style.setProperty('--z', Math.min(innerWidth / W, innerHeight / H)); addEventListener('resize', quitZ);
$('quit').addEventListener('pointerdown', () => { const t = performance.now(); calmTap = t - tapAt > CALM; tapAt = t; }, true);
/** 押したことにしてよいか。キー(detail が 0)は、出てすぐだけ受けない */
const sober = e => !side && !$('quit').hidden && (e.detail ? calmTap : performance.now() - quitAt > CALM);
$('quit').firstElementChild.style.backgroundImage = `url(${window.ART.quit})`; $('cont').style.backgroundImage = `url(${window.ART.b_cont})`; $('bye').style.backgroundImage = `url(${window.ART.b_quit})`;
$('cont').onclick = e => { if (!sober(e)) return; $('quit').hidden = true; room.host.inert = false; setTimeout(() => { if (!halt || busy) return; halt = false; if (!side) resume(); }, cue() ? 0 : REFUGE); };
$('bye').onclick = e => { if (!sober(e)) return; $('quit').hidden = true; if (sealed()) watch(true); leave(); };
/** 勝ちは決まっていて、「勝ち」になる前の芝居の途中か(2027-01-01、本人：抜けても記録を付ける)。羽根つき=最後の墨を塗る所、初喧嘩=とどめの後。ほかの3本は、決まったコマに「勝ち」になる */
function sealed() {
  const s = room.win['__' + room.name]; if (room.name === 'vs') return s.settle(); if (room.name !== 'hane') return false;
  const g = s.demo ? s.demo.back && s.demo.back.g : s.g, T = s.C.T; return !!g && !g.over && g.loser === 'm' && (g.ph === 'fall' || g.ph === 'paint') && g.ink.m + (g.ph === 'fall' || g.n >= T.paint - 40 ? 1 : 0) >= T.ink;
}
addEventListener('keydown', e => { if ($('quit').hidden || side) return; if (e.key === 'Escape') { e.preventDefault(); if (!e.repeat) $('cont').click(); } else if (e.key === 'ArrowLeft') $('cont').focus(); else if (e.key === 'ArrowRight') $('bye').focus(); });
/** 初めて勝ったら覚えておき、メニューに戻った時にハンコを押す。もう済んでいれば何もしない */
function watch(sure = false) { const q = LIST.find(e => e.game === room.name); if (!stamps[room.name] && (sure || q.won(room.win))) { fresh = room.name; stamps[room.name] = 1; try { localStorage.setItem(KEY, JSON.stringify(stamps)); } catch {} } }

// ---- 横持ち。スマホを横にしたら全部止めて、マグマが断る。縦に戻したら続きから(遊んでいる途中なら「再開！」を出す。ほかは、持ち直す間、1秒だけ待つ)。パソコンとタブレットでは出さない
const flat = matchMedia('(orientation: landscape) and (max-height: 500px) and (pointer: coarse)'), WAIT = 1000, lying = () => flat.matches && !(room && room.free());   // 初喧嘩をパッドで遊んでいる間だけは、横でもよい
/** 案内が出ている時に、パッドのボタンが押されたら、初喧嘩をパッドに切り替える */
function padUp() { if (!side || !room || room.name !== 'vs') return; try { if ([...navigator.getGamepads()].some(p => p && p.connected && p.buttons.some(b => b.pressed))) room.win.__vs.use('pad'); } catch {} }
function turn() {
  if (lying() === side) { if (side) refuse(); return; } side = !side; sideAt = 0; sideW = ''; clearTimeout(back); const el = $('side'); el.hidden = false; el.className = side ? '' : 'wait';
  if (!side) { back = setTimeout(resume, !room ? 0 : cue() ? SETTLE : WAIT); return; }
  unRe(); if (room) room.held.clear();
  if (!still) { dispatchEvent(new Event('blur')); still = true; if (ac) ac.suspend().catch(() => {}); } refuse();   // blur=押している指を、ゲームに離させる
}
function go() { $('side').hidden = true; if (halt) return; unRe(); still = false; if (room && !hold) room.gap = true; if (ac && !document.hidden) ac.resume().catch(() => {}); for (const f of pile.splice(0)) requestAnimationFrame(f); if (room) { dispatchEvent(new Event('touchend')); press(); } }   // gap=止まっていた分を、ゲームの時計から抜く touchend=止まっている間に入った部屋の音を起こす
/** 案内の画面。マグマはひたすらタバコを吸っている。t=時刻(ミリ秒)。吸う→ふーっと吐く→手元で煙が上がる、の5秒をくり返す */
let sideAt = 0, sideN = -1, sideW = '';
function smoke(q, X, top, n) {
  const blob = (x, y, r, a, c) => { q.globalAlpha = a; q.fillStyle = c; x = Math.round(x); y = Math.round(y); q.fillRect(x - r, y - r + 1, r * 2 + 1, r * 2 - 1); q.fillRect(x - r + 1, y - r, r * 2 - 1, r * 2 + 1); };
  if (n >= 90) for (let i = 0; i < 17; i++) { const x = Math.round(X + 36 + Math.sin(i * .5 - n * .08) * (.4 + i * .14)), y = top + 22 - i * 2; q.globalAlpha = .9 * (1 - i / 17); q.fillStyle = '#8488a4'; q.fillRect(x + 1, y, 1, 2); q.fillStyle = '#f8f8fc'; q.fillRect(x, y, 1, 2); }   // 手元の煙
  const L = []; for (let i = 0; i < 16; i++) { const a = n - 112 - i * 5; if (a >= 0 && a < 90) L.push([X + 9 + a * .46 * (1 - a / 300), top + 20 - a * a * .0042 + Math.sin(i * 2.1) * a * .06, 1 + Math.floor(a / 15), 1 - a / 90]); }   // 吐いた煙。白い幕の上でも見えるよう、下に影を敷く
  for (const [x, y, r, a] of L) blob(x + 1, y + 1, r, a * .55, '#6c7090'); for (const [x, y, r, a] of L) blob(x, y, r, a * .9, '#f8f8fc'); q.globalAlpha = 1;
}
function refuse(t = performance.now()) {
  if (!art.say || !art.say.width) return; const w = innerWidth, h = innerHeight, all = art.say.width + 2 + art.smoB.width, k = Math.min(h / 150, w / (all + 24)), z = Math.max(1, Math.round(k * (devicePixelRatio || 1))), lw = Math.ceil(w / k), lh = Math.ceil(h / k), y = $('yoko'), q = y.getContext('2d'), size = [lw, lh, z, k].join();
  if (sideW !== size) { sideW = size; y.width = lw * z; y.height = lh * z; y.style.width = lw * k + 'px'; y.style.height = lh * k + 'px'; } q.setTransform(z, 0, 0, z, 0, 0); q.imageSmoothingEnabled = false; sideAt = sideAt || t; const n = Math.floor((t - sideAt) / 1000 * 60) % 300; const top = Math.max(0, 300 - lh), foot = 288 - top, x = Math.floor((lw - all) / 2), m = Math.floor((lw - W) / 2);
  for (let i = -1; i < 2; i++) { q.save(); q.translate(m + (i ? i + 1 : 0) * W, 0); if (i & 1) q.scale(-1, 1); q.drawImage(art.bg, 0, top, W, H - top, 0, 0, W, H - top); q.restore(); }   // 背景は鏡うつしで横へつなぐ
  const X = x + 27, i = n < 90 ? art.smoA : art.smoB; q.fillStyle = 'rgba(36,16,20,.35)'; q.fillRect(X - 24, foot - 2, 46, 4); q.drawImage(i, X - (n < 90 ? 24 : 27), foot - i.height); smoke(q, X, foot - i.height, n); q.drawImage(art.say, x + art.smoB.width + 2, foot - 112);
}

// ---- 絵と押す所。絵は 240×360 を3倍で描き、絵馬の上に透明なボタンを重ねる
const art = {}, load = Object.entries(window.ART).map(([k, v]) => { const i = art[k] = new Image(); i.src = v; return i.decode().catch(() => {}); });
// 下のボタンの書体(題名や「再挑戦」と同じ)。読めなくても、待たせずに元の字で出す
try { const f = new FontFace('Kanban', Uint8Array.from(atob(window.MOJI), q => q.charCodeAt(0))); load.push(Promise.race([f.load().then(q => document.fonts.add(q)), new Promise(r => setTimeout(r, 1000))]).catch(() => {})); } catch { /* 書体を足せない所 */ }
const mid = (k, x, y, z = 1) => { const i = art[k], w = i.width * z, h = i.height * z; c.drawImage(i, Math.round(x - w / 2), Math.round(y - h / 2), Math.round(w), Math.round(h)); };
const buttons = LIST.map((q, i) => { const b = document.createElement('button'); b.type = 'button'; b.onclick = e => { if (e.detail) b.blur(); choose(i); }; $('board').append(b); return b; });
const place = () => buttons.forEach((b, i) => { const [x, y, w, h] = EMA(i); b.style.cssText = `left:${x / W * 100}%;top:${y / H * 100}%;width:${w / W * 100}%;height:${h / H * 100}%`; }); place();
const gate = document.createElement('button'); gate.type = 'button'; gate.style.cssText = 'inset:0;width:100%;height:100%'; gate.setAttribute('aria-label', 'タップではじめる'); gate.onclick = () => {
  if (open || busy || still || soto) return; wake(); if (opT) return opSkip(); grab('mochi').then(o => { if (ac && !bank.done) unpack(o); }).catch(() => {});
  if (first(SEEN)) curtain(() => begin(OP)); else enterMenu();
};
let rerun = false;   // 「思い出」から見返している芝居
/** 芝居を始める。その間はメニューを閉じておき、画面を覆うボタンで押したことを受ける */
function begin(a, again = false) { act = a; rerun = again; opT = opAt = 1; open = false; label(); gate.setAttribute('aria-label', 'つぎへ'); if (!gate.isConnected) $('board').append(gate); }
function enterMenu() { const drop = opT && act === IK && !rerun; opT = 0; rerun = false; open = true; gate.remove(); if (drop) fall(); label(); }
/** 初喧嘩の札を落とし始める */
function fall() { five = true; waitT = 0; dropT = DROP.all; play('fx_slap', .7, .8); place(); } $('board').append(gate);
// ---- マグマの一言(2026-12-31、本人が選んだ文なので変えない)。初めてハンコが落ちた少し後に、1回だけ。記録が本当に残っている時だけ言う
const KIROKU = 'oshogatsu-kiroku', SAY = { wait: 40, guard: 30, end: 420 }; let sayW = 0, sayT = 0;   // wait=ハンコが落ちてから出るまで guard=出てすぐの連打を受けない end=ひとりでに消えるまで(コマ)。sayW=出るまでの残り sayT=出てからのコマ
const cover = document.createElement('button'); cover.type = 'button'; cover.style.cssText = 'inset:0;width:100%;height:100%'; cover.setAttribute('aria-label', '記録は残してあるから、いつやめてもいいぞ。'); cover.onclick = () => { if (still || busy || sayT < SAY.guard) return; play('fx_slap', .7, 1.1); mum(); };
/** k のハンコが落ちた時に呼ぶ。X の中は、記録が残るか確かめられていないので言わない。4本そろった時は、若手が怒る芝居に譲る */
function promise(k) { if (first(KIROKU) && !ready() && !/Twitter/i.test(navigator.userAgent) && (kept(KEY) || '').includes(`"${k}"`)) sayW = SAY.wait; }
/** 引っ込める。出る前なら、取りやめて次の機会に回す */
function mum() { sayW = 0; if (!sayT) return; sayT = 0; cover.remove(); try { localStorage.setItem(KIROKU, '1'); } catch {} }
function tickSay() { if (sayT) { if (++sayT > SAY.end) mum(); } else if (sayW && $('sure').hidden && $('omoide').hidden && --sayW === 0) { sayT = 1; play('koto52', .6); $('board').append(cover); cover.focus({ preventScroll: true }); } }
function drawSay() { c.globalAlpha = Math.min(1, sayT / 10); c.fillStyle = 'rgba(16,10,28,.66)'; c.fillRect(0, 0, W, H); ippuku(108, (sayT + 72) % 300, true); c.globalAlpha = Math.min(1, sayT / 10); c.drawImage(art.kiroku, Math.round(W / 2 - art.kiroku.width / 2), FOOT - 98 - art.kiroku.height); c.globalAlpha = 1; }
// ---- X の中のブラウザで開いた人への案内(2026-12-31、本人の案。台詞も本人の文なので変えない)。X の中の記録は、Safari や Chrome とは別になる。題名の前に1枚だけ出す。始めは「ブラウザで開く」だけで、外へ出られなかった人にだけ、コピーと「このまま遊ぶ」を出す(本人が選んだ)
const peek = k => { try { return localStorage.getItem(k); } catch { return null; } }, SOTO = 'oshogatsu-soto', UA = navigator.userAgent; let soto = /Twitter(?!bot)/i.test(UA) && peek(SOTO) !== '1';   // 1=「このまま遊ぶ」を押した。もう出さない(記録が残らない所なら、毎回出る) 2=「ブラウザで開く」を押したことがある。始めから3つとも出す
const HERE = location.host + location.pathname, plateB = (k, s, el = 'button') => { const b = document.createElement(el); if (el === 'button') b.type = 'button'; b.draggable = false; b.setAttribute('aria-label', s); b.style.cssText = `position:absolute;border-radius:6px;left:${32 / W * 100}%;width:${176 / W * 100}%;height:${32 / H * 100}%;background:url(${window.ART['s_' + k]}) 0 0/100% 100%;image-rendering:pixelated`; return b; };
const PHONE = /iP(hone|ad|od)/.test(UA);   // iPhone の X は、外へ出す手を全部塞いでいる(2027-01-01、本人の実機で確かめた)。飛べないボタンは出さず、X の下の帯の「⋮」→「ブラウザで開く」を札と矢印で教える
const sotoB = !soto ? [] : PHONE ? [plateB('stay', 'このまま遊ぶ')] : [plateB('open', 'ブラウザで開く', 'a'), plateB('copy', 'リンクをコピー'), plateB('stay', 'このまま遊ぶ')]; let sotoT = 0;
/** 押す所を並べる。始めは1つ。外へ出られなかったら、残りの2つを足す */
function sotoSet(more) { sotoB.forEach((b, i) => { b.hidden = i > 0 && !more; b.style.top = (more ? [250, 286, 322] : [262, 0, 0])[i] / H * 100 + '%'; }); }
if (soto && PHONE) {
  const [stay] = sotoB, q = document.createElement('div'); q.id = 'shita'; q.setAttribute('role', 'note'); q.textContent = '画面の下の「⋮」を押して、「ブラウザで開く」'; q.style.cssText = `position:absolute;left:${18 / W * 100}%;width:${204 / W * 100}%;top:${284 / H * 100}%;height:${52 / H * 100}%;background:url(${window.ART.s_shita}) 0 0/100% 100%;image-rendering:pixelated;color:transparent;font-size:1px;overflow:hidden;pointer-events:none;user-select:none;-webkit-user-select:none`;
  stay.style.top = 246 / H * 100 + '%'; gate.hidden = true; $('board').append(q, stay); stay.hidden = peek(SOTO) !== '2'; if (stay.hidden) sotoT = setTimeout(() => { stay.hidden = false; try { localStorage.setItem(SOTO, '2'); } catch {} }, 5000);   // 「このまま遊ぶ」は、5秒たっても居る人にだけ足す(本人が選んだ)。一度出たら、次は始めから出す。無くすと、X が「⋮」を変えた時に誰も遊べなくなる
  stay.onclick = () => { if (still || busy) return; clearTimeout(sotoT); try { localStorage.setItem(SOTO, '1'); } catch {} curtain(() => { soto = false; q.remove(); stay.remove(); gate.hidden = false; }); };
} else if (soto) {
  const [go, copy, stay] = sotoB; gate.hidden = true; $('board').append(...sotoB); let tried = peek(SOTO) === '2'; try { tried = tried || !!(history.state && history.state.soto); } catch {} sotoSet(tried);   // 飛んだ先が「開けません」の画面だった時に、戻って来ても詰まないように。覚えておけない所のために、履歴にも書く
  go.href = /Android/i.test(UA) ? `intent://${HERE}#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end` : 'https://' + HERE;   // Android は、いつものブラウザ。正式に約束された手ではないので、だめな時の道(コピー)を残す
  go.onclick = e => { if (still || busy) { e.preventDefault(); return; } try { localStorage.setItem(SOTO, '2'); } catch {} try { history.replaceState({ soto: 1 }, ''); } catch {} clearTimeout(sotoT); sotoT = setTimeout(() => { if (soto) sotoSet(true); }, 1500); };
  copy.onclick = async () => {
    if (still || busy) return; const u = 'https://' + HERE; let ok = false; try { await navigator.clipboard.writeText(u); ok = true; } catch { const t = document.createElement('textarea'); t.value = u; t.readOnly = true; t.style.cssText = 'position:fixed;left:0;top:0;opacity:0;font-size:16px;user-select:text;-webkit-user-select:text'; document.body.append(t); t.select(); t.setSelectionRange(0, u.length); try { ok = document.execCommand('copy'); } catch {} t.remove(); }
    if (ok) { copy.style.backgroundImage = `url(${window.ART.s_done})`; copy.setAttribute('aria-label', 'コピーした！'); setTimeout(() => { copy.style.backgroundImage = `url(${window.ART.s_copy})`; copy.setAttribute('aria-label', 'リンクをコピー'); }, 2000); }
  };
  stay.onclick = () => { if (still || busy) return; clearTimeout(sotoT); try { localStorage.setItem(SOTO, '1'); } catch {} curtain(() => { soto = false; for (const b of sotoB) b.remove(); gate.hidden = false; }); };
}
/** 案内の画面。題名の下で、マグマが一服しながら言う */
function outside() { mid('head1', 120, 16); mid('head2', 120, 48); c.save(); c.translate(0, 240 - FOOT); ippuku(100, frame % 300, true); c.restore(); c.drawImage(art.soto, Math.round(120 - art.soto.width / 2), 136 - art.soto.height); if (PHONE) c.drawImage(art.s_yaji, 143, 340 + (frame % 40 < 20 ? 0 : 3)); }   // 矢印は、X の帯の「⋮」の真上(本人の画面では、絵の左から152点)
function label() { buttons.forEach((b, i) => { const q = LIST[i]; b.hidden = !open || i > 3 && !five; b.setAttribute('aria-label', q.game ? q.name + (stamps[q.game] ? '(済)' : '') : 'じゅんび中'); }); $('credit').hidden = open || opT > 0; $('foot').classList.toggle('full', open); $('mute').textContent = mute ? '音を出す' : '音を消す'; $('trial').hidden = !TRIAL || !open; $('wipe').hidden = !open; $('album').hidden = !open || !MOVIES.some(m => m.seen()); $('trial').textContent = ready() ? '試し：まっさら' : '試し：4本済み'; }
// ---- 記録を消す。遊ぶ人のブラウザが覚えている物は、これで全部。ゲームが新しく覚える物を足したら、ここにも足す(同じ置き場所を使うほかのページの物は消さない)
const KEPT = [KEY, SEEN, IKARI, 'mochi-seen', 'hane-seen', 'matsu-seen', 'tako-seen', 'magma-taiketsu-magma', 'magma-taiketsu-sakura', 'magma-taiketsu-keys', 'magma-taiketsu-seen', SOTO, KIROKU]; let sureAt = 0;   // ハンコ・オープニングと怒る芝居を見た印・説明を見た印・使える相手・ボタンの割り当て
function forget(keys) { mum(); stamps = {}; five = false; waitT = dropT = downT = 0; fresh = ''; for (const k of keys) try { localStorage.removeItem(k); } catch {} }
/** 題名の画面へ戻す。消した後は、開き直した時と同じに、題名からオープニングへ進む(2027-01-01、本人が見つけた) */
function title() { open = false; opT = 0; gate.setAttribute('aria-label', 'タップではじめる'); $('board').append(gate); label(); }
/** 念押しを出す・しまう。出ている間は、後ろのメニューを押せない */
function sure(on) { $('sure').hidden = !on; $('menu').inert = on; sureAt = performance.now(); (on ? $('keep') : $('wipe')).focus(); }
$('sure').firstElementChild.style.backgroundImage = `url(${window.ART.sure})`; $('keep').style.backgroundImage = `url(${window.ART.b_keep})`; $('gone').style.backgroundImage = `url(${window.ART.b_wipe})`;
$('wipe').onclick = e => { if (e.detail) e.target.blur(); if (!open || room || busy || still || !$('sure').hidden) return; mum(); play('fx_slap', .7, .9); sure(true); };
$('keep').onclick = () => { if (still) return; play('fx_slap', .7, 1.1); sure(false); };
$('gone').onclick = () => { if (still || $('sure').hidden || performance.now() - sureAt < 400) return; forget(KEPT); place(); label(); play('fx_slam', .8, .8); sure(false); curtain(title); };   // 出てすぐの0.4秒は、連打のはずみとみて受けない
addEventListener('keydown', e => { if ($('sure').hidden || still) return; if (e.key === 'Escape') { e.preventDefault(); $('keep').click(); } else if (e.key === 'ArrowLeft') $('keep').focus(); else if (e.key === 'ArrowRight') $('gone').focus(); });
// ---- 思い出(2026-12-31、本人の案)。1回きりのオープニングやエンディングを、見た物だけ、ここから見返せる。まだ見ていない物は、あることも見せない
const kept = k => { try { return localStorage.getItem(k); } catch { return null; } }, film = s => () => { if (!ready2) return need(film(s)); curtain(() => { $('menu').hidden = true; fresh = ''; downT = 0; enter('vs', s); }); };
const MOVIES = [{ k: 'op', seen: () => !first(SEEN), run: () => curtain(() => begin(OP, true)) }, { k: 'ik', seen: () => !first(IKARI), run: () => curtain(() => begin(IK, true)) }, { k: 'end', seen: () => kept('magma-taiketsu-magma') === '2', run: film('end') }, { k: 'tono', seen: () => kept('magma-taiketsu-sakura') === '1', run: film('tono') }];   // 初喧嘩の 1・2 の意味は、osho5-proto の keep と unlock
for (const m of MOVIES) { const b = m.b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', { op: 'オープニング', ik: '若手、怒る', end: 'エンディング', tono: 'おまけ' }[m.k]); b.style.backgroundImage = `url(${window.ART['om_' + m.k]})`; b.onclick = () => { if (still || busy || $('omoide').hidden) return; play('fx_slap', .8, 1.1); album(false); m.run(); }; $('om-back').before(b); }
$('om-head').src = window.ART.om; art.om.decode().catch(() => {}).then(() => $('om-head').style.setProperty('--w', art.om.width + 'px')); $('om-back').style.backgroundImage = `url(${window.ART.b_back})`;
function album(on) { for (const m of MOVIES) m.b.hidden = !m.seen(); $('omoide').hidden = !on; $('menu').inert = on; (on ? MOVIES.find(m => m.seen()).b : $('album')).focus(); }
$('album').onclick = e => { if (e.detail) e.target.blur(); if (!open || room || busy || still || !$('omoide').hidden || !MOVIES.some(m => m.seen())) return; mum(); play('fx_slap', .7, .9); album(true); };
$('om-back').onclick = () => { if (still) return; play('fx_slap', .7, 1.1); album(false); };
addEventListener('keydown', e => { if ($('omoide').hidden || still) return; if (e.key === 'Escape') { e.preventDefault(); $('om-back').click(); return; } const d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!d) return; e.preventDefault(); const L = [...$('omoide').querySelectorAll('button:not([hidden])')], i = L.indexOf(document.activeElement); L[Math.max(0, Math.min(L.length - 1, i + d))].focus(); });
/** 試し用。4本とも済んだ所にする。もう済んでいれば、初喧嘩の記録も含めて、初めて遊ぶ所に戻す */
$('trial').onclick = e => { if (e.detail) e.target.blur(); if (!open || room || busy) return; mum(); if (ready()) forget([SEEN, IKARI, KIROKU, 'magma-taiketsu-magma', 'magma-taiketsu-sakura', 'magma-taiketsu-seen']); else for (const q of LIST.slice(0, 4)) stamps[q.game] = 1; try { localStorage.setItem(KEY, JSON.stringify(stamps)); } catch {} place(); label(); };
$('mute').onclick = e => { mute = !mute; label(); if (e.detail) e.target.blur(); };
let held = -1; buttons.forEach((b, i) => { b.addEventListener('pointerdown', () => { held = i; }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(k, () => { held = -1; }); });
/** 初喧嘩の札の、地面からの高さ。加速して落ち、着いてから1度だけ跳ねる */
const lift = n => { if (n < DROP.hit) { const u = Math.max(0, (n - DROP.fall) / (DROP.hit - DROP.fall)); return 364 * (1 - u * u); } if (n >= DROP.hop) return 0; const u = (n - DROP.hit) / (DROP.hop - DROP.hit); return 14 * 4 * u * (1 - u); };
/** 落ちてくる所の影。だんだん広がって濃くなる */
function shade(n, x, y, w, h) { if (n >= DROP.hit) return; const u = Math.min(1, n / DROP.hit), s = Math.round(w * (.25 + .75 * u) / 2); c.fillStyle = `rgba(36,16,20,${(.18 + .34 * u).toFixed(2)})`; c.fillRect(x + w / 2 - s, y + h - 9, s * 2, 8); c.fillRect(x + w / 2 - s + 5, y + h - 12, s * 2 - 10, 14); }
/** 着いた時の土煙。左右へ広がって消える */
function dust(n, x, y, w, h) { const u = n / (DROP.all - DROP.hit); c.globalAlpha = 1 - u; for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, k = i >> 1, r = Math.round(5 + k % 3 * 2 + u * 5), X = Math.round(x + w / 2 + s * (w / 2 - 30 + k * 6 + u * (14 + k * 5))), Y = Math.round(y + h - 3 - k % 4 * 4 - u * (6 + k * 3)); c.fillStyle = k % 2 ? '#d8b888' : '#f0dcb4'; c.fillRect(X - r, Y - r + 2, r * 2, r * 2 - 4); c.fillRect(X - r + 2, Y - r, r * 2 - 4, r * 2); } c.globalAlpha = 1; }
/** オープニングを1コマ進める。音は餅つきの束の物だけ */
function opTick() {
  if (opT >= act.end) { try { localStorage.setItem(act.key, '1'); } catch {} curtain(enterMenu); return; } const t = ++opT, koto = (n, v = .6) => play('koto52', v, 2 ** (n / 12));
  if (act === IK) { if (t === IK.say) koto(0); if (t === IK.hush + 50) koto(1, .4); if (t === IK.yell) { play('fx_slam', 1, .8); play('fx_slap', .9, .7); play('don', 1, .9); shake = 10; } if (t === IK.turn) koto(7); if (t === IK.guard) { play('fx_thud', .9, .8); play('ki', .8); } return; }
  if (t === 16) koto(12); if (t === 56) koto(8); if (t >= OP.run && t < OP.stop && (t - OP.run) % 10 === 4) play('fx_thud', .25 + (t - OP.run) / 100, 1.6); if (t === OP.stop) play('fx_thud', .7, 1.1); if (t === OP.ask) play('fx_slap', .7, .9); if (t === OP.hush + 60) koto(7); if (t === OP.say) koto(0, .8); if (t === OP.dots) koto(1, .5);
}
/** 押したら次の区切りへ(叫ぶ → 振り向く → メニュー)。出てすぐは、連打のはずみとみて受けない */
function opSkip() { if (opT - opAt < 40) return; opT = opAt = act.marks.map(k => act[k]).find(n => n > opT) || act.end; }
const FOOT = 304, low = (a, w) => { c.fillStyle = 'rgba(36,16,20,.38)'; c.fillRect(a - w, FOOT - 2, w * 2, 4); c.fillRect(a - w + 4, FOOT - 3, w * 2 - 8, 6); };
/** 一服しているマグマ。turned=若手の方を向いた後 */
function ippuku(m, n, turned) { const i = n < 90 ? art.smoA : art.smoB; low(m, 22); c.save(); if (!turned) { c.translate(m * 2, 0); c.scale(-1, 1); } c.drawImage(i, m - (n < 90 ? 24 : 27), FOOT - i.height); smoke(c, m, FOOT - i.height, n); c.restore(); }
/** 左を向いた若手。k=art.op_w の何番目か */
function wakate(k, x, dy = 0) { low(x, 18); c.save(); c.translate(x, 0); c.scale(-1, 1); c.drawImage(art.op_w, k * 70, 0, 70, 90, -35, FOOT - 88 + dy, 70, 90); c.restore(); }
function anger() {
  const t = opT, m = 74, x = 164, y = t - IK.yell; c.drawImage(art.op_bg, 0, 0); if (shake > .4 && !calm) c.translate(0, frame % 2 ? Math.round(shake) : -Math.round(shake)); c.drawImage(art.op_bg, 0, 0);
  if (y >= 0 && y < 70) { c.fillStyle = '#fff4d8'; for (let i = 0; i < 40; i++) { const a = (i + (i * 7 % 5) * .13) / 40 * 6.283, r = 104 + i * 37 % 34, w = .018 + i * 13 % 7 * .004; c.beginPath(); c.moveTo(x + Math.cos(a) * r, 232 + Math.sin(a) * r); c.lineTo(x + Math.cos(a - w) * 460, 232 + Math.sin(a - w) * 460); c.lineTo(x + Math.cos(a + w) * 460, 232 + Math.sin(a + w) * 460); c.fill(); } }   // 叫んだ所の、まわりから寄る線。動かないので、動きを減らす設定でも出す
  ippuku(m, t >= IK.turn ? 1000 + t : (t + 60) % 300, t >= IK.turn); wakate(y < 0 ? 9 : t < IK.guard ? 7 : 10, x + (t >= IK.shiver && y < 0 && (t >> 1) % 2 ? 1 : 0));
  if (t >= IK.say && t < IK.hush) c.drawImage(art.ik_1, 8, 206 - art.ik_1.height); if (y >= 0 && t < IK.guard) c.drawImage(art.ik_2, 236 - art.ik_2.width, 214 - art.ik_2.height);
}
function opening() {
  const t = opT, m = 74, u = Math.min(1, Math.max(0, (t - OP.run) / (OP.stop - OP.run))), x = Math.round(280 - 116 * u), turned = t >= OP.turn;
  c.drawImage(art.bg, 0, 0); ippuku(m, turned ? 1000 + t : (t + 72) % 300, turned);   // 若手に背を向けて吸っている。背景は題名と同じ昼。4本遊んだ後の anger() と初喧嘩は夕方
  if (t >= OP.run) { const k = t < OP.stop ? Math.floor((t - OP.run) / 4) % 6 : t < OP.ask ? 6 : t < OP.hush ? 7 : 8, dy = k === 6 && (t >> 3) % 2 ? 1 : 0; wakate(k, x, dy); }
  if (t >= OP.ask && t < OP.hush - 10) c.drawImage(art.op_1, 236 - art.op_1.width, 216 - art.op_1.height); if (t >= OP.say && t < OP.stun) c.drawImage(art.op_2, 8, 206 - art.op_2.height); if (t >= OP.dots) c.drawImage(art.op_3, x - 22, 218 - art.op_3.height);
}
function draw() {
  c.setTransform(3, 0, 0, 3, 0, 0); c.imageSmoothingEnabled = false; if (opT) return act === IK ? anger() : opening(); c.drawImage(art.bg, 0, 0);
  if (soto) return outside(); if (!open) { mid('small', 120, 96); mid('big', 120, 146); if (frame % 60 < 42) mid('go', 120, 316); return; }
  c.fillStyle = 'rgba(28,20,60,.28)'; c.fillRect(0, 0, W, H); if (shake > .4 && !calm) c.translate(0, frame % 2 ? Math.round(shake) : -Math.round(shake)); mid('head1', 120, 16); mid('head2', 120, 48);
  LIST.forEach((q, i) => {
    if (i > 3 && !five) return; const [x, y0, w, h] = EMA(i), n = i > 3 && dropT ? DROP.all - dropT : DROP.all, y = y0 - lift(n); if (n < DROP.all) shade(n, x, y0, w, h); if (n < DROP.fall) return; c.drawImage(art[(five && i < 4 ? 'mini' : 'ema') + i], x, y + (held === i && q.game ? 2 : 0)); if (n >= DROP.hit && n < DROP.all) dust(n - DROP.hit, x, y0, w, h); if (!q.game || !stamps[q.game]) return;
    const late = fresh === q.game ? downT : 0; if (late > 6) return; mid(five ? 'stamp2' : 'stamp', x + (five && i < 4 ? 20 : w - (five ? 17 : 24)), y + (five && i < 4 ? 36 : h - (five ? 17 : 44)), 1 + late * .35);   // 上から落ちてくる
  }); if (sayT) drawSay();
}
function fit() { const r = $('wall').getBoundingClientRect(), k = Math.min(r.width / W, r.height / H); if (!k) return; $('board').style.width = W * k + 'px'; $('board').style.height = H * k + 'px'; for (const n of ['sure', 'omoide']) $(n).style.setProperty('--z', k); }
let last = 0, rest = 0;
function tick() { frame++; shake *= .8; if (opT && !busy) opTick(); if (downT > 0 && !busy && --downT === 0) { play('fx_slam', .9); shake = 4; promise(fresh); fresh = ''; } if (open && !busy) tickSay();
  if (open && !five && !busy && !fresh && $('sure').hidden && $('omoide').hidden && ready() && ++waitT > 45) { waitT = 0; if (first(IKARI)) curtain(() => begin(IK)); else { fall(); label(); } } else if (dropT > 0) { const n = DROP.all - --dropT; if (n === DROP.hit) { play('fx_slam', 1, .7); play('fx_thud', 1, .7); shake = 12; } else if (n === DROP.hop) { play('fx_thud', .5, .9); shake = 3; } } }   // 最後のハンコの少し後に、若手が怒る芝居。その後、初喧嘩の札が落ちてくる
function loop(t) { padUp(); if (lying() !== side) turn(); if (side && Math.floor(t / 50) !== sideN) { sideN = Math.floor(t / 50); refuse(t); } if (still) { rest = re ? Math.min(80, rest + t - last) : 0; last = t; while (re && rest >= 1000 / 60 - .5) { rest -= 1000 / 60; tickRe(); } if (re) drawGo(art.again, re); requestAnimationFrame(loop); return; } rest = Math.min(80, rest + t - last); last = t; if (room) { while (rest >= 1000 / 60 - .5) { rest -= 1000 / 60; if (hold) tickGo(); tickAsk(); } if (hold) drawGo(); if (room.ask.t) drawAsk(); watch(); } else { while (rest >= 1000 / 60 - .5) { rest -= 1000 / 60; tick(); } tickSong(); draw(); } requestAnimationFrame(loop); }
addEventListener('resize', fit); new ResizeObserver(fit).observe($('wall')); fit(); label(); document.addEventListener('touchmove', e => { if (!e.composedPath().some(n => n.id === 'waza' || n.id === 'menu' && n !== $('menu'))) e.preventDefault(); }, { passive: false });   // 初喧嘩の技表とボタンの設定だけは、指で送れる
addEventListener('keydown', e => { if (!open && !still && !soto && !e.repeat && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); gate.click(); } });
window.__menu = { get open() { return open; }, get room() { return room; }, get ac() { return ac; }, get busy() { return busy; }, get mute() { return mute; }, get stamps() { return stamps; }, get downT() { return downT; }, get frame() { return frame; }, get out() { return out; }, get side() { return side; }, get still() { return still; }, get halt() { return halt; }, get re() { return re; }, midway: () => !!room && midway(), get ask() { return room && room.ask.t > ARM ? (room.ask.win ? ['back'] : ['retry', 'back']) : null; }, get hold() { return hold || (room && room.fresh() ? 1 : 0); }, get five() { return five; }, get dropT() { return dropT; }, get opT() { return opT; }, set opT(v) { opT = v; }, OP, IK, get act() { return act; }, set act(v) { act = v; }, draw, song, bank, buttons, leave, choose, KEPT, MOVIES, get rerun() { return rerun; }, get soto() { return soto; }, get stale() { return stale; }, SAY, get sayW() { return sayW; }, get sayT() { return sayT; }, set sayT(v) { sayT = v; } };
flat.addEventListener('change', turn); addEventListener('resize', turn); Promise.all(load).then(() => { turn(); last = performance.now(); draw(); wait(''); requestAnimationFrame(t => { last = t; loop(t); }); heavy(); });
}
