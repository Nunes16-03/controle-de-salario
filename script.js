let salario = 0, saldo = 0, gastos = [];

// formatação de moeda e utilitários
const formatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function showToast(msg, timeout = 3000) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    Object.assign(container.style, { position: 'fixed', right: '20px', bottom: '20px', zIndex: 9999 });
    document.body.appendChild(container);
  }
  const t = document.createElement('div');
  Object.assign(t.style, { background: '#222', color: '#fff', padding: '10px 14px', borderRadius: '8px', marginTop: '8px', boxShadow: '0 4px 10px rgba(0,0,0,0.2)' });
  t.textContent = msg;
  container.appendChild(t);
  setTimeout(() => { t.remove(); }, timeout);
}

// Carregar dados
function carregarDados() {
  const s = localStorage.getItem('salario');
  const g = localStorage.getItem('gastos');
  if (s) { salario = parseFloat(s); document.getElementById('salario').value = salario; }
  if (g) { gastos = JSON.parse(g); atualizarLista(); }
  atualizarSaldo();
  atualizarGrafico();
}

// Saldo
function atualizarSaldo() {
  const totalGastos = gastos.reduce((a, b) => a + b.valor, 0);
  saldo = salario - totalGastos;
  const saldoEl = document.getElementById('saldo');
  saldoEl.innerText = formatter.format(saldo);
  saldoEl.style.color = saldo < 0 ? 'red' : 'green';
  // atualiza saldo do header
  const headerSaldo = document.getElementById('header-saldo');
  if (headerSaldo) {
    headerSaldo.textContent = `Saldo: ${formatter.format(saldo)}`;
    headerSaldo.style.color = saldo < 0 ? '#f28b82' : '#1b5e20';
  }
  // barra de progresso
  const prog = document.getElementById('progresso');
  if (prog) {
    const usedPct = salario > 0 ? Math.min(100, Math.round((totalGastos / salario) * 100)) : 0;
    prog.style.width = usedPct + '%';
    prog.textContent = usedPct + '%';
    prog.setAttribute('aria-valuenow', usedPct);
    prog.style.background = usedPct >= 90 ? '#f44336' : usedPct >= 70 ? '#ff9800' : '#4CAF50';
  }
  if (salario > 0 && saldo < salario * 0.1 && saldo > 0) showToast('⚠️ Saldo baixo!');
  atualizarResumo();  // MELHORIA 3
}

// Salário
function definirSalario() {
  const v = parseFloat(document.getElementById('salario').value);
  if (isNaN(v) || v <= 0) { showToast('Digite um salário válido!'); return; }
  salario = v; localStorage.setItem('salario', salario); atualizarSaldo(); showToast('Salário definido!');
}

// Registrar gasto
function registrarGasto() {
  const desc = document.getElementById('descricao').value.trim();
  const val = parseFloat(document.getElementById('valor').value);
  const cat = document.getElementById('categoria').value;
  if (!desc || isNaN(val) || val <= 0) { showToast('Digite valores válidos!'); return; }
  // recalcula saldo atual para garantir validação correta
  const disponivel = salario - gastos.reduce((a, b) => a + b.valor, 0);
  if (val > disponivel) { showToast('Saldo insuficiente!'); return; }
  const gasto = { descricao: desc, valor: val, categoria: cat, data: new Date().toISOString() };
  gastos.push(gasto); localStorage.setItem('gastos', JSON.stringify(gastos));
  adicionarGastoNaLista(gasto, gastos.length - 1); atualizarSaldo(); atualizarGrafico();
  document.getElementById('descricao').value = ''; document.getElementById('valor').value = '';
  showToast('Gasto registrado');
}

// normaliza string para classes CSS (remove acentos/espacos)
function normalizeCategory(cat) {
  return String(cat).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '').replace(/[^a-zA-Z0-9_-]/g, '');
}

// ✅ Agora com exibição de datas
// ✅ Agora com exibição de datas
function adicionarGastoNaLista(gasto, index) {
  const li = document.createElement('li');
  li.dataset.index = index;
  const info = document.createElement('div');
  info.className = 'gasto-info';
  const descricao = document.createElement('div');
  descricao.textContent = `${gasto.descricao} - ${formatter.format(gasto.valor)}`;
  const catLabel = document.createElement('span');
  const catClass = 'categoria-' + normalizeCategory(gasto.categoria);
  catLabel.className = `categoria-label ${catClass}`;
  catLabel.textContent = `[${gasto.categoria}]`;
  descricao.appendChild(catLabel);
  info.appendChild(descricao);

  // 🗓️ Exibir data de registro
  const dataEl = document.createElement('div');
  dataEl.style.fontSize = '12px';
  dataEl.style.color = '#666';
  const dataLocal = new Date(gasto.data).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  dataEl.textContent = `Registrado em: ${dataLocal}`;
  info.appendChild(dataEl);

  // 🗓️ Exibir data de registro
  const dataEl = document.createElement('div');
  dataEl.style.fontSize = '12px';
  dataEl.style.color = '#666';
  const dataLocal = new Date(gasto.data).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  dataEl.textContent = `Registrado em: ${dataLocal}`;
  info.appendChild(dataEl);

  const buttons = document.createElement('div');
  buttons.className = 'gasto-buttons';
  const btnEdit = document.createElement('button');
  btnEdit.className = 'edit';
  btnEdit.type = 'button';
  btnEdit.textContent = '✏️';
  btnEdit.addEventListener('click', () => openEditModal(index));
  const btnDel = document.createElement('button');
  btnDel.className = 'delete';
  btnDel.type = 'button';
  btnDel.textContent = '🗑️';
  btnDel.addEventListener('click', () => excluirGasto(index));
  buttons.appendChild(btnEdit);
  buttons.appendChild(btnDel);

  li.appendChild(info);
  li.appendChild(buttons);
  document.getElementById('listaGastos').appendChild(li);
}

// Excluir
function excluirGasto(index) {
  if (!confirm('Confirma exclusão deste gasto?')) return;
  gastos.splice(index, 1); localStorage.setItem('gastos', JSON.stringify(gastos));
  atualizarLista(); atualizarSaldo(); atualizarGrafico();
  showToast('Gasto excluído');
}

// Editar
let editIndex = null;
const modalBackdrop = document.getElementById('modal-backdrop');
const editDescricao = document.getElementById('edit-descricao');
const editValor = document.getElementById('edit-valor');
const editCategoria = document.getElementById('edit-categoria');
const btnSaveEdit = document.getElementById('btnSaveEdit');
const btnCancelEdit = document.getElementById('btnCancelEdit');

function openEditModal(index) {
  editIndex = index;
  const g = gastos[index];
  if (!g) return showToast('Gasto não encontrado');
  editDescricao.value = g.descricao;
  editValor.value = g.valor;
  editCategoria.value = g.categoria;
  modalBackdrop.classList.add('show');
  modalBackdrop.setAttribute('aria-hidden', 'false');
  editDescricao.focus();
}

function closeEditModal() {
  editIndex = null;
  modalBackdrop.classList.remove('show');
  modalBackdrop.setAttribute('aria-hidden', 'true');
}

// salvar edição validando saldo
function saveEdit() {
  const d = editDescricao.value.trim();
  const v = parseFloat(editValor.value);
  const c = editCategoria.value;
  if (!d || isNaN(v) || v <= 0 || !c) return showToast('Valores inválidos!');
  const somaOutros = gastos.filter((_, i) => i !== editIndex).reduce((a, b) => a + b.valor, 0);
  if (v + somaOutros > salario) return showToast('Valor excede saldo disponível!');
  const g = gastos[editIndex];
  g.descricao = d; g.valor = v; g.categoria = c;
  localStorage.setItem('gastos', JSON.stringify(gastos));
  atualizarLista(); atualizarSaldo(); atualizarGrafico();
  closeEditModal();
  showToast('Gasto atualizado');
}

// Atualiza lista
function atualizarLista() {
  const lista = document.getElementById('listaGastos'); lista.innerHTML = '';
  gastos.forEach((g, i) => adicionarGastoNaLista(g, i));
}

// Próximo mês
function proximoMes() {
  if (gastos.length === 0) { showToast('Não há gastos!'); return; }
  if (!confirm('Gerar PDF e iniciar novo mês?')) return;
  gerarPDF();
  const historico = JSON.parse(localStorage.getItem('historico') || '[]');
  historico.push({ data: new Date().toISOString(), gastos });
  localStorage.setItem('historico', JSON.stringify(historico));

  gastos = []; localStorage.setItem('gastos', JSON.stringify(gastos));
  atualizarLista(); atualizarSaldo(); atualizarGrafico();
  showToast('✅ Novo mês iniciado!');
}

// Gerar PDF
function gerarPDF() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  doc.setFontSize(16); doc.text("Gastos do Mês", 10, 20);
  let y = 30; doc.setFontSize(12); doc.text("Descrição | Valor | Categoria | Data", 10, y); y += 10;
  gastos.forEach(g => {
    const data = new Date(g.data).toLocaleDateString('pt-BR');
    doc.text(`${g.descricao} | ${formatter.format(g.valor)} | ${g.categoria} | ${data}`, 10, y);
    y += 8;
    if (y > 280) { doc.addPage(); y = 20; }
  });
  doc.text(`Total: ${formatter.format(gastos.reduce((a, b) => a + b.valor, 0))}`, 10, y + 5);
  doc.save("Gastos_Mes.pdf");
}

// Gráfico
let chart = null;
function atualizarGrafico() {
  const ctx = document.getElementById('grafico').getContext('2d');
  const categorias = ["Alimentação", "Transporte", "Lazer", "Contas", "Outros"];
  const valores = categorias.map(cat => gastos.filter(g => g.categoria === cat).reduce((a, b) => a + b.valor, 0));
  if (chart) chart.destroy();
  chart = new Chart(ctx, { type: 'bar', data: { labels: categorias, datasets: [{ label: 'Gastos', data: valores, backgroundColor: ['#a5d6a7', '#90caf9', '#ffcc80', '#f48fb1', '#bcaaa4'] }] }, options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } } });
  atualizarResumo();
  atualizarResumo();
}

function toggleTheme() {
  document.body.classList.toggle("dark");
  const isDark = document.body.classList.contains("dark");
  localStorage.setItem("theme", isDark ? "dark" : "light");
  document.getElementById("toggleTheme").setAttribute("aria-pressed", isDark);
  document.getElementById("toggleTheme").textContent = isDark ? "Modo Claro" : "Modo Escuro";
}

function applySavedTheme() {
  const savedTheme = localStorage.getItem("theme") || "light";
  if (savedTheme === "dark") {
    document.body.classList.add("dark");
    document.getElementById("toggleTheme").setAttribute("aria-pressed", true);
    document.getElementById("toggleTheme").textContent = "Modo Claro";
  } else {
    document.getElementById("toggleTheme").setAttribute("aria-pressed", false);
    document.getElementById("toggleTheme").textContent = "Modo Escuro";
  }
}

function abrirAjuda() {
  showToast("Em breve: Funcionalidade de ajuda detalhada!");
}

function exportarCSV() {
  if (gastos.length === 0) {
    showToast('Nenhum gasto para exportar!');
    return;
  }
  const headers = 'Descrição,Valor,Categoria,Data\\n';
  const rows = gastos.map(g => `${g.descricao},${g.valor},${g.categoria},${new Date(g.data).toLocaleDateString('pt-BR')}`).join('\\n');
  const headers = 'Descrição,Valor,Categoria,Data\\n';
  const rows = gastos.map(g => `${g.descricao},${g.valor},${g.categoria},${new Date(g.data).toLocaleDateString('pt-BR')}`).join('\\n');
  const csvContent = headers + rows;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'gastos.csv';
  link.click();
  showToast('CSV exportado!');
}

function filtrarGastos() {
  const searchTerm = document.getElementById('search').value.toLowerCase();
  const filterCat = document.getElementById('filter-categoria').value;
  const lista = document.getElementById('listaGastos');
  const items = lista.querySelectorAll('li');
  items.forEach((li, index) => {
    const gasto = gastos[index];
    const matchesSearch = gasto.descricao.toLowerCase().includes(searchTerm);
    const matchesFilter = !filterCat || gasto.categoria === filterCat;
    li.style.display = matchesSearch && matchesFilter ? '' : 'none';
  });
}

function atualizarResumo() {
  const resumoDiv = document.getElementById('resumoCategorias');
  if (!resumoDiv) return;
  const categorias = {};
  gastos.forEach(g => {
    categorias[g.categoria] = (categorias[g.categoria] || 0) + g.valor;
  });
  let html = '<h3>Resumo por Categoria:</h3><ul>';
  Object.entries(categorias).forEach(([cat, total]) => {
    html += `<li>${cat}: ${formatter.format(total)}</li>`;
  });
  html += '</ul>';
  resumoDiv.innerHTML = html;
}

function baixarGrafico() {
  if (!chart) {
    showToast('Gráfico não disponível!');
    return;
  }
  const link = document.createElement('a');
  link.download = 'grafico-gastos.png';
  link.href = chart.canvas.toDataURL('image/png');
  link.click();
  showToast('Gráfico baixado!');
}

// ligar listeners
// ligar listeners
document.addEventListener('DOMContentLoaded', () => {
  const sBtn = document.getElementById('btnSalvarSalario');
  if (sBtn) sBtn.addEventListener('click', definirSalario);
  const rBtn = document.getElementById('btnRegistrar');
  if (rBtn) rBtn.addEventListener('click', registrarGasto);
  const pBtn = document.getElementById('btnProximo');
  if (pBtn) pBtn.addEventListener('click', proximoMes);
  const valorInput = document.getElementById('valor');
  if (valorInput) valorInput.addEventListener('keyup', (e) => { if (e.key === 'Enter') registrarGasto(); });
  btnSaveEdit.addEventListener('click', saveEdit);
  btnCancelEdit.addEventListener('click', closeEditModal);
  modalBackdrop.addEventListener('click', (e) => { if (e.target === modalBackdrop) closeEditModal(); });
  modalBackdrop.addEventListener('click', (e) => { if (e.target === modalBackdrop) closeEditModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeEditModal(); });
  const toggle = document.getElementById('toggleTheme');
  if (toggle) toggle.addEventListener('click', toggleTheme);
  const help = document.getElementById('btnHelp');
  if (help) help.addEventListener('click', abrirAjuda);
  const csvBtn = document.getElementById('btnExportCSV');
  if (csvBtn) csvBtn.addEventListener('click', exportarCSV);
  const searchInput = document.getElementById('search');
  const filterSelect = document.getElementById('filter-categoria');
  if (searchInput) searchInput.addEventListener('input', filtrarGastos);
  if (filterSelect) filterSelect.addEventListener('change', filtrarGastos);
  const chartBtn = document.getElementById('btnDownloadChart');
  if (chartBtn) chartBtn.addEventListener('click', baixarGrafico);
  applySavedTheme();
  carregarDados();
});

