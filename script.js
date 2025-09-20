/* ========= Guardião da Lagoa — PARTE 1/2 =========
   Configuração, estado, dados e construção do tabuleiro.
   Cole esta parte ANTES da Parte 2.
*/
(function (window) {
  "use strict";

  // --- helpers ---
  function shuffle(arr) { let a = (arr || []).slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
  function normalizeString(s) { return (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(); }
  function $id(id) { return document.getElementById(id); }

  // --- config / estado ---
  const BOARD_SIZE = 50;
  const MAX_MEMORY_PAIRS = 8;
  const INITIAL_MEMORY_PAIRS = 3;

  const state = {
    BOARD_SIZE,
    playerPos: 0,
    score: 0,
    roundStep: 0,
    streak: 0,
    level: 1,                // aumenta a cada ciclo completo
    questionsPool: [],
    riddlesPool: [],
    foundWords: new Set(),   // palavras já encontradas (persistem)
    memoryPairs: INITIAL_MEMORY_PAIRS,
    collectRunning: false,
    lastCollectScore: 0,
    awaiting: false         // evita ações simultâneas
  };

  // --- textos / dados ---
  const narratives = shuffle([
    "A Lagoa sempre foi espaço de convivência — cuidar dela é cuidar da memória.",
    "A extração de barro alimentou uma economia local ligada às olarias.",
    "A ocupação irregular trouxe problemas de drenagem e assoreamento.",
    "Mutirões comunitários foram fundamentais para reduzir lixo nas margens.",
    "Projetos de requalificação já propuseram calçadões, píer e memorial.",
    "Educação ambiental aparece como ferramenta central para recuperação."
  ]);

  // perguntas com 4 alternativas (a = index da alternativa correta)
  const questionBank = shuffle([
    { q: "Qual povo indígena aparece nas memórias das margens?", opts: ["Quixelôs", "Tupinambá", "Kariri", "Potiguara"], a: 0 },
    { q: "Por que a lagoa ficou conhecida como 'Telha'?", opts: ["Barro usado em olarias", "Nome de uma família", "Tipo de vegetação", "Peixe local"], a: 0 },
    { q: "Que problema aumentou após o aterramento e ocupações?", opts: ["Assoreamento e enchentes", "Mais turismo", "Aumento de peixes", "Melhora na água"], a: 0 },
    { q: "Que ação comunitária ajudou a recuperar trechos das margens?", opts: ["Mutirões de limpeza", "Construção de muros", "Venda de terrenos", "Pesca profissional"], a: 0 },
    { q: "Que proposta é recorrente em projetos de requalificação?", opts: ["Píer e calçadões", "Estacionamento", "Terminal rodoviário", "Aeroporto"], a: 0 },
    { q: "Qual prática escolar ajuda a preservar a lagoa?", opts: ["Educação ambiental", "Aulas de corrida", "Lições de pesca comercial", "Venda de artesanato"], a: 0 },
    { q: "O barro da lagoa era usado principalmente para…", opts: ["Fazer telhas", "Fazer móveis", "Fazer cestas", "Fazer barcos"], a: 0 },
    { q: "Qual é consequência do assoreamento?", opts: ["Perda de profundidade e peixes", "Aumento da navegabilidade", "Mais praias", "Clima frio"], a: 0 }
  ]);

  const riddleBank = shuffle([
    { q: "Sou o local que deu nome ao jogo e à memória local. Quem sou?", a: "lagoa da telha" },
    { q: "Sou o povo indígena lembrado nas margens. Quem sou?", a: "quixelos" },
    { q: "Sou a atividade artesanal que usava a argila. O que sou?", a: "olaria" },
    { q: "Sou a ação coletiva que limpa e cuida das margens. O que sou?", a: "mutirao" },
    { q: "Sou a prática educativa que promove cuidado ambiental. O que sou?", a: "educacao ambiental" }
  ]);

  // palavras do caça-palavras (sem PRAIA e sem repetições)
  const wordSearchWords = [
    "LAGOA","TELHA","QUIXELOS","OLARIA","MUTIRAO","ASSOREAMENTO",
    "PEIXES","MEMORIA","COMUNIDADE","EDUCACAO","SANEAMENTO","PATRIMONIO",
    "BIODIVERSIDADE","MARGEM","REQUALIFICACAO","HABITAT","ECOLOGIA"
  ];

  // traps/extras no tabuleiro
  const traps = {
    4: { msg: "⚠️ Lixo acumulado — volte 2 casas.", move: -2 },
    11: { msg: "⚠️ Canal entupido — perca 1 ponto.", move: 0, points: -1 },
    18: { msg: "⚠️ Obra mal planejada — volte 3 casas.", move: -3 },
    27: { msg: "🌱 Mutirão comunitário — avance 3 casas.", move: +3 },
    33: { msg: "🐟 Retorno dos peixes — ganhe 2 pontos.", move: 0, points: +2 },
    41: { msg: "🌳 Plantio nas margens — avance 2 casas.", move: +2 }
  };

  // --- DOM refs (preenchidas em cacheDOM) ---
  const DOM = {
    startBtn: null, msg: null, board: null, progressBar: null, playerPosition: null,
    quizContainer: null, question: null, options: null,
    riddleContainer: null, riddle: null, riddleInput: null, riddleBtn: null,
    wordsearchContainer: null, wordsearch: null, wordList: null, foundWordsEl: null,
    collectContainer: null, collectGame: null, collectScore: null, collectTime: null,
    narrativeModal: null, narrativeText: null, narrativeContinue: null,
    feedback: null, dice: null,
    boardCells: []
  };

  function cacheDOM() {
    DOM.startBtn = $id("startBtn");
    DOM.msg = $id("message");
    DOM.board = $id("board");
    DOM.progressBar = $id("progressBar");
    DOM.playerPosition = $id("player-position");

    DOM.quizContainer = $id("quiz-container");
    DOM.question = $id("question");
    DOM.options = $id("options");

    DOM.riddleContainer = $id("riddle-container");
    DOM.riddle = $id("riddle");
    DOM.riddleInput = $id("riddle-answer");
    DOM.riddleBtn = $id("riddleBtn");

    DOM.wordsearchContainer = $id("wordsearch-container");
    DOM.wordsearch = $id("wordsearch");
    DOM.wordList = $id("word-list");
    DOM.foundWordsEl = $id("found-words");

    DOM.collectContainer = $id("collect-container");
    DOM.collectGame = $id("collect-game");
    DOM.collectScore = $id("collect-score");
    DOM.collectTime = $id("collect-time");

    DOM.narrativeModal = $id("narrative-modal");
    DOM.narrativeText = $id("narrative-text");
    DOM.narrativeContinue = $id("narrative-continue");

    // feedback + dice (fixos no canto)
    if (!document.getElementById("guard-feedback")) {
      const fb = document.createElement("div");
      fb.id = "guard-feedback";
      fb.style.position = "fixed";
      fb.style.bottom = "10px";
      fb.style.right = "10px";
      fb.style.background = "#fff";
      fb.style.padding = "8px";
      fb.style.border = "1px solid #ccc";
      fb.style.borderRadius = "8px";
      fb.style.fontWeight = "700";
      fb.style.zIndex = 1500;
      document.body.appendChild(fb);
      DOM.feedback = fb;
    } else DOM.feedback = document.getElementById("guard-feedback");

    if (!document.getElementById("guard-dice")) {
      const d = document.createElement("div");
      d.id = "guard-dice";
      d.style.position = "fixed";
      d.style.bottom = "60px";
      d.style.right = "10px";
      d.style.fontSize = "18px";
      d.style.background = "#fff";
      d.style.padding = "6px";
      d.style.border = "1px solid #ccc";
      d.style.borderRadius = "8px";
      d.style.zIndex = 1500;
      d.textContent = "🎲 -";
      document.body.appendChild(d);
      DOM.dice = d;
    } else DOM.dice = document.getElementById("guard-dice");
  }

  // --- construção do tabuleiro ---
  function buildBoard() {
    if (!DOM.board) return console.error("Elemento #board não encontrado.");
    DOM.board.innerHTML = "";
    DOM.boardCells = [];
    for (let i = 0; i < state.BOARD_SIZE; i++) {
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.dataset.index = i;
      if (traps[i]) cell.classList.add("trap");
      cell.textContent = i;
      DOM.board.appendChild(cell);
      DOM.boardCells.push(cell);
    }
    renderPlayer();
  }

  function renderPlayer() {
    if (!DOM.boardCells.length) return;
    DOM.boardCells.forEach(c => c.innerHTML = c.dataset.index);
    const active = DOM.boardCells[state.playerPos];
    if (active) active.innerHTML = `<div class="player">P</div><div style="font-size:10px;opacity:.6">${state.playerPos}</div>`;
    if (DOM.playerPosition) DOM.playerPosition.textContent = `Posição: ${state.playerPos} / ${state.BOARD_SIZE - 1}`;
    if (DOM.progressBar) DOM.progressBar.style.width = `${(state.playerPos / (state.BOARD_SIZE - 1)) * 100}%`;
    if (state.playerPos >= state.BOARD_SIZE - 1) showVictory();
  }

  function showVictory() {
    const text = "🏆 Parabéns! Você concluiu o tabuleiro e ajudou a preservar a memória da Lagoa da Telha!";
    if (DOM.narrativeModal && DOM.narrativeText && DOM.narrativeContinue) {
      DOM.narrativeText.textContent = text;
      DOM.narrativeModal.style.display = "flex";
      DOM.narrativeContinue.textContent = "Reiniciar";
      DOM.narrativeContinue.onclick = () => { DOM.narrativeModal.style.display = "none"; init(); };
    } else {
      alert(text);
      init();
    }
  }

  function hideAllPanels() {
    if (DOM.quizContainer) DOM.quizContainer.style.display = "none";
    if (DOM.riddleContainer) DOM.riddleContainer.style.display = "none";
    if (DOM.wordsearchContainer) DOM.wordsearchContainer.style.display = "none";
    if (DOM.collectContainer) DOM.collectContainer.style.display = "none";
    // quick/modal handled separately
  }

  function initWordList() {
    if (!DOM.wordList) return;
    DOM.wordList.innerHTML = "";
    wordSearchWords.forEach(w => {
      const el = document.createElement("div");
      el.className = "word-item";
      el.dataset.word = w.toUpperCase();
      el.textContent = w.toUpperCase();
      if (state.foundWords.has(w.toUpperCase())) el.classList.add("found");
      DOM.wordList.appendChild(el);
    });
    // status text
    if (DOM.foundWordsEl) {
      const found = [...state.foundWords].length;
      DOM.foundWordsEl.textContent = found ? `Palavras encontradas: ${found}` : "Palavras encontradas: Nenhuma";
    }
  }

  // inicialização principal
  function init() {
    cacheDOM();
    state.playerPos = 0;
    state.score = 0;
    state.roundStep = 0;
    state.streak = 0;
    state.level = 1;
    state.questionsPool = shuffle(questionBank.slice());
    state.riddlesPool = shuffle(riddleBank.slice());
    state.foundWords = new Set();
    state.memoryPairs = INITIAL_MEMORY_PAIRS;
    state.collectRunning = false;
    state.lastCollectScore = 0;
    if (DOM.msg) DOM.msg.innerHTML = "🌿 Bem-vindo! Clique em Iniciar Jogo para começar.";
    buildBoard();
    initWordList();
    hideAllPanels();
    renderPlayer();

    if (DOM.startBtn) {
      DOM.startBtn.disabled = false;
      DOM.startBtn.onclick = () => {
        // start: usa nextStep (Parte 2 sobrescreve a implementação real)
        DOM.startBtn.disabled = true;
        setTimeout(() => {
          try { window.GuardiaoGame.nextStep(); } catch (e) { console.warn("nextStep não pronto, será tentado novamente..."); setTimeout(() => {
            try { window.GuardiaoGame.nextStep(); } catch (_) { /* silencioso */ }
          }, 120); }
        }, 250);
      };
    }
    // feedback/dice defaults
    if (DOM.feedback) DOM.feedback.textContent = "";
    if (DOM.dice) DOM.dice.textContent = "🎲 -";
  }

  // expose a API para a parte 2
  // NOTE: nextStep é um placeholder seguro — Parte 2 irá sobrescrever ._nextStepImpl
  window.GuardiaoGame = {
    state,
    DOM,
    shuffle,
    randInt,
    normalizeString,
    questionBank,
    riddleBank,
    wordSearchWords,
    narratives,
    traps,
    buildBoard,
    renderPlayer,
    initWordList,
    hideAllPanels,
    showVictory,
    init,
    // placeholder de nextStep — espera implementação real em Parte 2
    _nextStepImpl: null,
    nextStep: function () {
      if (typeof window.GuardiaoGame._nextStepImpl === "function") {
        return window.GuardiaoGame._nextStepImpl();
      }
      // se não implementado ainda, tenta novamente depois
      console.warn("GuardiaoGame.nextStep chamado antes de estar pronto — esperando Parte 2...");
      setTimeout(() => {
        try { window.GuardiaoGame.nextStep(); } catch (e) { /* retry silently */ }
      }, 120);
    }
  };

  window.addEventListener("load", () => { setTimeout(() => { try { init(); } catch (e) { console.error(e); } }, 80); });

})(window);
/* ========= Guardião da Lagoa — PARTE 2/2 (Fluxo Garantido) ========= */
(function (window) {
  "use strict";
  const G = window.GuardiaoGame;
  if (!G) return console.error("Parte 1 não carregada.");
  const S = G.state, D = G.DOM;

  function showPopup(text, onContinue) {
    D.narrativeText.textContent = text;
    D.narrativeContinue.style.display = "inline-block";
    D.narrativeContinue.textContent = "Continuar";
    D.narrativeModal.style.display = "flex";
    D.narrativeContinue.onclick = () => {
      D.narrativeModal.style.display = "none";
      if (onContinue) onContinue();
    };
  }

  function feedback(msg, color = "#333") {
    if (D.feedback) { D.feedback.textContent = msg; D.feedback.style.color = color; }
    if (D.msg) D.msg.innerHTML = msg;
  }

  function updateUI() {
    D.playerPosition.textContent =
      `Posição: ${S.playerPos} / ${S.BOARD_SIZE - 1} | Pontos: ${S.score} | Nível: ${S.level}`;
    D.progressBar.style.width = `${(S.playerPos / (S.BOARD_SIZE - 1)) * 100}%`;
  }

  async function rollDiceAnimated(duration = 700) {
    return new Promise(res => {
      const spin = setInterval(() => D.dice.textContent = `🎲 ${G.randInt(1,6)}`,70);
      setTimeout(() => {
        clearInterval(spin);
        const val = G.randInt(1,6);
        D.dice.textContent = `🎲 ${val}`;
        res(val);
      }, duration);
    });
  }

  async function animateMove(steps) {
    for (let i = 0; i < steps; i++) {
      S.playerPos = Math.min(S.BOARD_SIZE-1, S.playerPos+1);
      G.renderPlayer(); updateUI();
      await new Promise(r => setTimeout(r, Math.max(80, 160-(S.level-1)*10)));
    }
  }

  function applyCellEffect(){
    const pos = S.playerPos, ev = G.traps[pos];
    if (ev) {
      if (ev.move) S.playerPos = Math.max(0, Math.min(S.BOARD_SIZE-1, S.playerPos+ev.move));
      if (ev.points) S.score += ev.points;
      showPopup(`${ev.msg}${ev.points ? ` Pontos: ${ev.points>0?'+':''}${ev.points}` : ''}`, () => {
        G.renderPlayer(); updateUI(); setTimeout(nextStep,150);
      });
    } else {
      if (Math.random()<0.18) {
        const e = [
          {msg:"🌧 Chuva — avance 1 casa", act:()=>S.playerPos++},
          {msg:"🧹 Mutirão — +1 ponto", act:()=>S.score++},
          {msg:"🐟 Peixe saltitante!", act:()=>{}}
        ][G.randInt(0,2)];
        e.act();
        showPopup(e.msg, ()=>{G.renderPlayer(); updateUI(); setTimeout(nextStep,150);});
      } else {
        const text = G.narratives[G.randInt(0,G.narratives.length-1)];
        showPopup(text, ()=> setTimeout(nextStep,150));
      }
    }
  }

  const sequence=["quiz","riddle","wordsearch","collect","memory"];
  async function nextStep(){
    if(S.playerPos>=S.BOARD_SIZE-1) return;
    if(S.awaiting)return; S.awaiting=true;
    const step = sequence[S.roundStep % sequence.length]; S.roundStep++;
    try{
      if(step==="quiz") await showQuiz();
      else if(step==="riddle") await showRiddle();
      else if(step==="wordsearch") await showWordsearch();
      else if(step==="collect") await startCollect();
      else if(step==="memory") await startMemory();
    }catch(e){console.error(e);}
    S.awaiting=false;
  }
  G.nextStep = nextStep;

  function showQuiz(){
    return new Promise(res=>{
      if(!S.questionsPool.length)S.questionsPool=G.shuffle(G.questionBank.slice());
      const q=S.questionsPool.pop();
      D.quizContainer.style.display="block";
      D.question.textContent=q.q; D.options.innerHTML="";
      q.opts.forEach((o,i)=>{
        const b=document.createElement("button");
        b.textContent=o;
        b.onclick=async()=>{
          D.quizContainer.style.display="none";
          if(i===q.a){
            S.score+=10; feedback("✅ +10 pts","green");
            const dice=await rollDiceAnimated(); await animateMove(dice); applyCellEffect();
          } else {
            S.score=Math.max(0,S.score-5);
            showPopup(`❌ Resposta correta: ${q.opts[q.a]} (-5 pts)`, ()=> setTimeout(nextStep,150));
          }
          updateUI(); res();
        };
        D.options.appendChild(b);
      });
    });
  }

  function showRiddle(){
    return new Promise(res=>{
      if(!S.riddlesPool.length)S.riddlesPool=G.shuffle(G.riddleBank.slice());
      const r=S.riddlesPool.pop();
      D.riddleContainer.style.display="block";
      D.riddle.textContent=r.q; D.riddleInput.value="";
      D.riddleBtn.onclick=async()=>{
        D.riddleContainer.style.display="none";
        if(G.normalizeString(D.riddleInput.value)===G.normalizeString(r.a)){
          S.score+=10; feedback("✅ Enigma correto +10 pts","green");
          const dice=await rollDiceAnimated(); await animateMove(dice); applyCellEffect();
        } else {
          S.score=Math.max(0,S.score-5);
          showPopup(`❌ Resposta correta: ${r.a} (-5 pts)`, ()=> setTimeout(nextStep,150));
        }
        updateUI(); res();
      };
    });
  }

  function showWordsearch(){
    return new Promise(res=>{
      D.wordsearchContainer.style.display="block";
      G.initWordList();
      const words=G.wordSearchWords.filter(w=>!S.foundWords.has(w));
      const cols=12,rows=12,grid=Array.from({length:rows},()=>Array(cols).fill(""));
      const dirs=[[1,0],[0,1],[1,1],[-1,0],[0,-1],[-1,-1],[1,-1],[-1,1]];
      function placeWord(w){
        for(let a=0;a<200;a++){
          const [dx,dy]=dirs[G.randInt(0,dirs.length-1)];
          const sx=G.randInt(0,cols-1),sy=G.randInt(0,rows-1);
          const ex=sx+dx*(w.length-1),ey=sy+dy*(w.length-1);
          if(ex<0||ex>=cols||ey<0||ey>=rows)continue;
          let ok=true;
          for(let k=0;k<w.length;k++){
            const x=sx+dx*k,y=sy+dy*k;
            if(grid[y][x]&&grid[y][x]!==w[k]){ok=false;break;}
          }
          if(!ok)continue;
          for(let k=0;k<w.length;k++){grid[sy+dy*k][sx+dx*k]=w[k];}
          return;
        }
      }
      words.forEach(w=>placeWord(w.toUpperCase()));
      const letters="ABCDEFGHIJKLMNOPQRSTUVWXYZ";
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)if(!grid[y][x])grid[y][x]=letters[G.randInt(0,letters.length-1)];
      D.wordsearch.innerHTML="";
      D.wordsearch.style.display="grid";
      D.wordsearch.style.gridTemplateColumns=`repeat(${cols},30px)`;
      D.wordsearch.style.gap="4px";

      let finished=false;
      function finish(msg){
        if(finished)return; finished=true;
        D.wordsearchContainer.style.display="none";
        showPopup(msg, ()=> setTimeout(nextStep,150));
        res();
      }
      function toggle(n){
        if(finished)return;
        n.classList.toggle("selected");
        const sel=[...D.wordsearch.querySelectorAll(".selected")];
        const str=sel.map(e=>e.textContent).join(""),rev=str.split("").reverse().join("");
        for(const w of words){
          if(str.includes(w)||rev.includes(w)){
            sel.forEach(e=>{e.classList.remove("selected");e.classList.add("found-letter");});
            S.foundWords.add(w); S.score+=5; updateUI();
            animateMove(1).then(()=>applyCellEffect());
            finish(`✅ Encontrou ${w}! +5 pts`);
          }
        }
      }
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
        const d=document.createElement("div");
        d.className="letter"; d.textContent=grid[y][x];
        d.onclick=()=>toggle(d);
        D.wordsearch.appendChild(d);
      }
      setTimeout(()=>{if(!finished)finish("⏭ Tempo esgotado, avançando...");},60000);
    });
  }

  function startCollect(){
    return new Promise(res=>{
      D.collectContainer.style.display="block";
      D.collectGame.innerHTML="";
      const h=D.collectGame.clientHeight||300;
      let collected=0; const items=[];
      const spawner=setInterval(spawn,Math.max(300,800-S.level*50));
      function spawn(){
        const el=document.createElement("div");
        el.className="collect-item";
        const isTrash=Math.random()<0.8;
        el.textContent=isTrash?"🗑️":"🌿";
        el.style.left=`${G.randInt(5,90)}%`; el.style.top="-40px";
        D.collectGame.appendChild(el);
        const obj={dom:el,top:-40,speed:2+G.randInt(0,3)+S.level/2,isTrash};
        items.push(obj);
        el.onclick=()=>{if(isTrash){collected++;S.score++;feedback("♻️ +1","green");}else{collected=Math.max(0,collected-1);S.score=Math.max(0,S.score-1);feedback("⚠️ -1","red");}
          el.remove(); updateUI();};
      }
      let raf;
      function animate(){for(let i=items.length-1;i>=0;i--){const o=items[i];o.top+=o.speed;o.dom.style.top=`${o.top}px`;if(o.top>h){o.dom.remove();items.splice(i,1);}}raf=requestAnimationFrame(animate);}animate();
      let timeLeft=Math.max(8,16-S.level); D.collectTime.textContent=`Tempo: ${timeLeft}s`;
      const timer=setInterval(()=>{timeLeft--;D.collectTime.textContent=`Tempo: ${timeLeft}s`;if(timeLeft<=0)end();},1000);
      function end(){
        clearInterval(timer);clearInterval(spawner);cancelAnimationFrame(raf);
        items.forEach(o=>o.dom.remove());
        D.collectContainer.style.display="none";
        const bonusSteps=Math.floor(collected/10),bonusPoints=bonusSteps*10;
        S.score+=bonusPoints;
        showPopup(`♻️ ${collected} coletados ${bonusSteps?`+${bonusPoints} pts`:""}`, ()=> {
          if(bonusSteps) animateMove(bonusSteps).then(()=>applyCellEffect());
          else applyCellEffect();
          setTimeout(nextStep,600);
        });
        res();
      }
    });
  }

  function startMemory(){
    return new Promise(res=>{
      const pairs=Math.min(S.memoryPairs,8);
      const icons=G.shuffle(["🐟","🌿","🏠","🧹","🌳","🦆","🛶","🧺"]).slice(0,pairs);
      const deck=G.shuffle([...icons,...icons]);
      D.narrativeModal.style.display="flex";
      D.narrativeContinue.style.display="none";
      D.narrativeText.innerHTML="";
      const grid=document.createElement("div");
      grid.style.display="grid"; grid.style.gridTemplateColumns=`repeat(${Math.min(6,pairs*2)},60px)`; grid.style.gap="8px";
      D.narrativeText.appendChild(grid);
      deck.forEach(ic=>{
        const c=document.createElement("div");
        c.className="memory-card"; c.textContent="❓"; c.dataset.icon=ic;
        c.style.border="1px solid #999"; c.style.padding="10px"; c.style.fontSize="22px";
        grid.appendChild(c);
      });
      let first=null,matches=0;
      grid.querySelectorAll(".memory-card").forEach(card=>{
        card.onclick=()=>{
          if(card.classList.contains("matched")||card===first)return;
          card.textContent=card.dataset.icon;
          if(!first){first=card;return;}
          if(first.dataset.icon===card.dataset.icon){
            card.classList.add("matched"); first.classList.add("matched"); matches+=2; first=null;
            if(matches===deck.length){
              const pts=pairs*5; S.score+=pts;
              showPopup(`🧠 Memória completa +${pts} pts`, ()=>{
                animateMove(1).then(()=>{
                  S.level++;
                  S.memoryPairs=Math.min(S.memoryPairs+1,8);
                  updateUI();
                  setTimeout(nextStep,250); // <- reforço para chamar próxima etapa
                  res();
                });
              });
            }
          } else {
            setTimeout(()=>{card.textContent="❓"; first.textContent="❓"; first=null;},700);
          }
        };
      });
    });
  }
})(window);