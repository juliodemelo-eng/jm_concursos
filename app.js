// Estado Global
const state = {
  db: null,              // Dados completos combinados
  currentConcurso: null, // ID do concurso atual (ex: 'pp_rn')
  questoes: [],
  links: [],
  videos: [],
  score: { correct: 0, wrong: 0 }
};

// Elementos DOM - Camadas
const layerHome = document.getElementById('layer-home');
const layerStudy = document.getElementById('layer-study');
const btnBack = document.getElementById('btn-back');
const concursoCards = document.querySelectorAll('.concurso-card:not(.disabled)');
const studyTitle = document.getElementById('study-title');

// Elementos DOM - Abas e Conteúdo
const navItems = document.querySelectorAll('.nav-item');
const tabContents = document.querySelectorAll('.tab-content');
const questoesContainer = document.getElementById('questoes-container');
const linksContainer = document.getElementById('links-container');
const videosContainer = document.getElementById('videos-container');
const filterDisciplina = document.getElementById('filter-disciplina');
const scoreCorrectEl = document.getElementById('score-correct');
const scoreWrongEl = document.getElementById('score-wrong');

// Inicialização
async function init() {
  setupNavigation();
  setupLayers();
  await loadData();
}

// Carregar Múltiplos Arquivos JSON
async function loadData() {
  try {
    console.log("Iniciando fetch dos dados fatiados...");

    // 1. Lista de arquivos JSON que vamos buscar do GitHub/Vercel
    const arquivosQuestoes = [
      'db_execucao_penal.json',
      'db_legislacao.json',
      'db_penal.json',
      'db_constitucional.json',
      'db_processo_penal.json',
      'db_informatica.json',
      'db_portugues.json'
    ];

    // 2. Busca todas as questões simultaneamente (se o arquivo não existir, retorna array vazio para não quebrar)
    const questoesPromises = arquivosQuestoes.map(arquivo => 
      fetch(arquivo).then(res => res.ok ? res.json() : []).catch(() => [])
    );

    // 3. Busca links e vídeos separados
    const linksPromise = fetch('db_links.json').then(res => res.ok ? res.json() : []).catch(() => []);
    const videosPromise = fetch('db_videos.json').then(res => res.ok ? res.json() : []).catch(() => []);

    // 4. Espera a nuvem responder tudo
    const resultadosQuestoes = await Promise.all(questoesPromises);
    const dadosLinks = await linksPromise;
    const dadosVideos = await videosPromise;

    // 5. Junta todas as questões de todos os arquivos em uma única lista
    let todasAsQuestoes = [];
    resultadosQuestoes.forEach(blocoMateria => {
      if (Array.isArray(blocoMateria)) {
        todasAsQuestoes = todasAsQuestoes.concat(blocoMateria);
      }
    });

    // 6. Monta o estado final simulando a estrutura original para o app rodar liso
    state.db = {
      'pp_rn': {
        questoes: todasAsQuestoes,
        links: dadosLinks,
        videos: dadosVideos
      }
    };

    console.log("Dados multi-arquivos carregados e combinados com sucesso!");
  } catch (error) {
    console.error("Erro ao carregar os dados:", error);
  }
}

// Configurar Camadas (Navegação Home <-> Study)
function setupLayers() {
  concursoCards.forEach(card => {
    card.addEventListener('click', () => {
      try {
        const concursoId = card.getAttribute('data-concurso');
        const concursoName = card.querySelector('h3').textContent;
        console.log(`Card clicado: ID=${concursoId}, Nome=${concursoName}`);
        openStudyPanel(concursoId, concursoName);
      } catch (err) {
        console.error("Erro no clique do card:", err);
      }
    });
  });

  btnBack.addEventListener('click', () => {
    layerStudy.classList.remove('active');
    layerHome.classList.add('active');
  });
}

function openStudyPanel(concursoId, concursoName) {
  try {
    if (!state.db || !state.db[concursoId]) {
      alert("Aguarde um momento, os dados estão sendo carregados.");
      return;
    }

    state.currentConcurso = concursoId;
    const data = state.db[concursoId];
    state.questoes = data.questoes || [];
    state.links = data.links || [];
    state.videos = data.videos || [];
    state.score = { correct: 0, wrong: 0 };

    studyTitle.textContent = concursoName;
    scoreCorrectEl.textContent = '0';
    scoreWrongEl.textContent = '0';
    
    navItems.forEach(nav => nav.classList.remove('active'));
    tabContents.forEach(tab => tab.classList.remove('active'));
    document.querySelector('[data-target="tab-questoes"]').classList.add('active');
    document.getElementById('tab-questoes').classList.add('active');

    renderFilters();
    renderQuestoes('all');
    renderLinks();
    renderVideos();

    layerHome.classList.remove('active');
    layerStudy.classList.add('active');
  } catch (error) {
    console.error("Erro ao abrir o painel de estudos:", error);
  }
}

// Configurar Navegação Inferior (Abas)
function setupNavigation() {
  navItems.forEach(item => {
    item.addEventListener('click', () => {
      navItems.forEach(nav => nav.classList.remove('active'));
      tabContents.forEach(tab => tab.classList.remove('active'));
      
      item.classList.add('active');
      const targetId = item.getAttribute('data-target');
      document.getElementById(targetId).classList.add('active');
    });
  });
  setupFilterListener();
}

// Filtros
function renderFilters() {
  const disciplinas = [...new Set(state.questoes.map(q => q.disciplina))];
  
  filterDisciplina.innerHTML = '<option value="all">Todas as Disciplinas</option>';
  
  disciplinas.forEach(d => {
    const option = document.createElement('option');
    option.value = d;
    option.textContent = d;
    filterDisciplina.appendChild(option);
  });
}

function setupFilterListener() {
  filterDisciplina.addEventListener('change', (e) => {
    renderQuestoes(e.target.value);
  });
}

// Renderizar Questões (Flashcards)
function renderQuestoes(filter) {
  questoesContainer.innerHTML = '';
  
  let filtered = state.questoes;
  if (filter !== 'all') {
    filtered = state.questoes.filter(q => q.disciplina === filter);
  }

  if (filtered.length === 0) {
    questoesContainer.innerHTML = '<p style="text-align:center; color: var(--text-muted); margin-top: 2rem;">Nenhuma questão encontrada para este filtro.</p>';
    return;
  }

  filtered.forEach(q => {
    const card = document.createElement('div');
    card.className = 'card questao-card';
    
    let alternativasHtml = '';
    if (q.alternativas && typeof q.alternativas === 'object' && !Array.isArray(q.alternativas)) {
      alternativasHtml = Object.keys(q.alternativas).map(key => {
        return `
          <button class="btn-alt btn-alt-multi" data-val="${key}">
            <span class="alt-letter">${key}</span>
            <span class="alt-text">${q.alternativas[key]}</span>
          </button>
        `;
      }).join('');
    } else if (Array.isArray(q.alternativas)) {
      alternativasHtml = q.alternativas.map(alt => `
        <button class="btn-alt" data-val="${alt}">
          ${alt}
        </button>
      `).join('');
    }

    card.innerHTML = `
      <span class="disciplina">${q.disciplina}</span>
      <p class="enunciado">${q.enunciado}</p>
      <div class="alternativas-col">
        ${alternativasHtml}
      </div>
      <div class="feedback">
        <div class="feedback-header"></div>
        <div class="feedback-text">${q.comentario}</div>
      </div>
    `;

    const btns = card.querySelectorAll('.btn-alt');
    const feedback = card.querySelector('.feedback');
    const feedbackHeader = card.querySelector('.feedback-header');

    btns.forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.classList.contains('selected') || btns[0].disabled) return;
        
        btns.forEach(b => b.disabled = true);
        
        const selected = btn.getAttribute('data-val');
        const isCorrect = selected === (q.gabarito || q.resposta);

        btn.classList.add('selected');
        btn.classList.add(isCorrect ? 'correct' : 'wrong');
        
        if (!isCorrect) {
          btns.forEach(b => {
            if(b.getAttribute('data-val') === (q.gabarito || q.resposta)) {
              b.style.borderColor = 'var(--correct-border)';
              b.style.color = 'var(--correct-text)';
              b.style.backgroundColor = 'var(--correct-bg)';
            }
          });
        }

        if (isCorrect) {
          state.score.correct++;
          scoreCorrectEl.textContent = state.score.correct;
          feedback.classList.add('correct-feedback');
          feedbackHeader.innerHTML = '<i class="ph-fill ph-check-circle"></i> Você Acertou!';
        } else {
          state.score.wrong++;
          scoreWrongEl.textContent = state.score.wrong;
          feedback.classList.add('wrong-feedback');
          feedbackHeader.innerHTML = '<i class="ph-fill ph-x-circle"></i> Você Errou!';
        }

        feedback.classList.add('show');
      });
    });

    questoesContainer.appendChild(card);
  });
}

// Renderizar Links
function renderLinks() {
  linksContainer.innerHTML = '';
  
  if(state.links.length === 0) {
     linksContainer.innerHTML = '<p style="text-align:center; color: var(--text-muted); margin-top: 2rem;">Nenhum link encontrado.</p>';
     return;
  }

  state.links.forEach(link => {
    const card = document.createElement('div');
    card.className = 'card media-card';
    card.innerHTML = `
      <h3>${link.titulo}</h3>
      <a href="${link.url}" target="_blank" rel="noopener noreferrer" class="btn-action">
        <i class="ph-bold ph-book-open"></i> Ler Lei Seca
      </a>
    `;
    linksContainer.appendChild(card);
  });
}

// Renderizar Vídeos
function renderVideos() {
  videosContainer.innerHTML = '';
  
  if(state.videos.length === 0) {
     videosContainer.innerHTML = '<p style="text-align:center; color: var(--text-muted); margin-top: 2rem;">Nenhum vídeo encontrado.</p>';
     return;
  }

  state.videos.forEach(video => {
    const card = document.createElement('div');
    card.className = 'card media-card';
    card.innerHTML = `
      <h3>${video.titulo || video.assunto}</h3>
      <a href="${video.url}" target="_blank" rel="noopener noreferrer" class="btn-action youtube">
        <i class="ph-bold ph-youtube-logo"></i> Assistir Aula
      </a>
    `;
    videosContainer.appendChild(card);
  });
}

// Rodar App
init();
