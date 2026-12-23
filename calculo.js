// Regras financeiras do app. Todo valor é um número inteiro de centavos.
const Calc = (() => {
  const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  const LIMITE = 99999999999; // R$ 999.999.999,99

  // "1.200,50", "1200,5", "1200.50" e "R$ 1.200" viram centavos; inválido ou negativo vira null
  function lerValor(txt) {
    let s = String(txt ?? '').replace(/R\$|\s/g, '');
    if (/^\d+\.\d{1,2}$/.test(s)) s = s.replace('.', ',');
    if (!/^(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/.test(s)) return null;
    const [r, c = ''] = s.replace(/\./g, '').split(',');
    const v = Number(r) * 100 + Number(c.padEnd(2, '0'));
    return Number.isSafeInteger(v) && v <= LIMITE ? v : null;
  }
  function numero(c) {
    const a = Math.abs(c), r = String(Math.floor(a / 100)).replace(/\B(?=(\d{3})+$)/g, '.');
    return (c < 0 ? '-' : '') + r + ',' + String(a % 100).padStart(2, '0');
  }
  const reais = c => (c < 0 ? '-' : '') + 'R$\u00a0' + numero(Math.abs(c));

  // Divide sem perder centavo: as primeiras parcelas recebem a sobra
  function dividir(total, n) {
    const base = Math.floor(total / n), sobra = total - base * n;
    return Array.from({ length: n }, (_, i) => base + (i < sobra ? 1 : 0));
  }

  const mesValido = m => /^(19|20|21)\d\d-(0[1-9]|1[0-2])$/.test(m);
  function somaMes(m, n) {
    const [a, k] = m.split('-').map(Number), t = a * 12 + k - 1 + n;
    return Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0');
  }
  const nomeMes = m => MESES[+m.slice(5) - 1];
  const mesAno = m => nomeMes(m) + ' de ' + m.slice(0, 4);
  function hoje(d = new Date()) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  const dataBR = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
  function lerData(txt) {
    const m = /^(\d\d)\/(\d\d)\/(\d{4})$/.exec(String(txt ?? '').trim());
    if (!m) return null;
    const d = new Date(+m[3], +m[2] - 1, +m[1]);
    if (+m[3] < 2000 || +m[3] > 2100 || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[1]) return null;
    return m[3] + '-' + m[2] + '-' + m[1];
  }

  // Total pago por parcela, ignorando estornos. Chave: "divida|parcela"
  function pagos(pagamentos) {
    const t = {};
    for (const p of pagamentos) if (!p.estornado)
      for (const i of p.itens) { const k = i.divida + '|' + i.parcela; t[k] = (t[k] || 0) + i.valor; }
    return t;
  }

  // Uma linha por parcela, com saldo e status. Lançamentos excluídos ficam fora.
  function linhas(dividas, pagamentos) {
    const pg = pagos(pagamentos), out = [];
    for (const d of dividas) if (!d.excluida) d.parcelas.forEach((p, i) => {
      const pago = pg[d.id + '|' + p.id] || 0, pendente = Math.max(0, p.valor - pago);
      out.push({ divida: d, parcela: p, n: i + 1, de: d.parcelas.length, devedor: d.devedor, credor: 3 - d.devedor,
        valor: p.valor, pago, pendente, excesso: Math.max(0, pago - p.valor), mes: p.mes,
        status: pendente === 0 ? 'pago' : pago > 0 ? 'parcial' : 'pendente' });
    });
    return out.sort((a, b) => a.mes < b.mes ? -1 : a.mes > b.mes ? 1 : a.divida.data < b.divida.data ? -1 : a.divida.data > b.divida.data ? 1 : a.divida.id < b.divida.id ? -1 : 1);
  }

  // Bruto e líquido de um conjunto de linhas. A compensação usa o que ainda está pendente.
  function resumo(ls) {
    const r = { qtd: ls.length, valor: { 1: 0, 2: 0 }, pago: { 1: 0, 2: 0 }, pendente: { 1: 0, 2: 0 } };
    for (const l of ls) { r.valor[l.devedor] += l.valor; r.pago[l.devedor] += l.valor - l.pendente; r.pendente[l.devedor] += l.pendente; }
    const dif = r.pendente[1] - r.pendente[2];
    r.liquido = Math.abs(dif);
    r.devedor = dif > 0 ? 1 : dif < 0 ? 2 : 0;
    r.situacao = !r.qtd ? 'vazio' : dif ? 'deve' : r.pendente[1] ? 'empate' : 'quitado';
    return r;
  }
  const resumoMes = (ls, mes) => resumo(ls.filter(l => l.mes === mes));

  // Confere um lançamento antes de salvar; devolve a mensagem de erro ou ''
  function erroDivida(d, pagoDe = {}) {
    if (!d.descricao) return 'Informe a descrição.';
    if (![1, 2].includes(d.devedor)) return 'Escolha quem deve pagar.';
    if (!Number.isSafeInteger(d.total) || d.total <= 0) return 'Informe um valor total maior que zero.';
    const n = d.parcelas.length;
    if (d.tipo === 'unico' ? n !== 1 : n < 2 || n > 60) return 'A quantidade de parcelas deve ficar entre 2 e 60.';
    for (const [i, p] of d.parcelas.entries()) {
      const nome = n > 1 ? 'A parcela ' + (i + 1) : 'O valor';
      if (!Number.isSafeInteger(p.valor) || p.valor <= 0) return nome + ' precisa ser maior que zero.';
      if (!mesValido(p.mes)) return 'Escolha o mês de vencimento' + (n > 1 ? ' da parcela ' + (i + 1) : '') + '.';
      const pg = pagoDe[d.id + '|' + p.id] || 0;
      if (p.valor < pg) return nome + ' não pode ficar abaixo do que já foi pago (' + reais(pg) + ').';
    }
    const soma = d.parcelas.reduce((s, p) => s + p.valor, 0);
    if (soma !== d.total) return 'As parcelas somam ' + reais(soma) + ', mas o total é ' + reais(d.total) + '.';
    return '';
  }

  const chave = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const repetida = (d, todas) => todas.find(o => !o.excluida && o.id !== d.id && o.devedor === d.devedor && o.total === d.total &&
    o.data === d.data && o.parcelas.length === d.parcelas.length && o.parcelas[0].mes === d.parcelas[0].mes && chave(o.descricao) === chave(d.descricao));

  // Lê um backup, aceitando só os campos conhecidos e valores coerentes
  function lerBackup(txt) {
    const falha = m => { throw new Error(m); };
    let b; try { b = JSON.parse(txt); } catch { falha('O arquivo não é um backup válido.'); }
    if (b?.formato !== 'jeitinho-de-dever' || !b.config || !Array.isArray(b.dividas) || !Array.isArray(b.pagamentos)) falha('O arquivo não é um backup deste aplicativo.');
    const s = (v, max) => String(v ?? '').slice(0, max), id = v => /^[\w-]{1,60}$/.test(v) ? v : falha('Backup com identificador inválido.');
    const dia = v => lerData(dataBR(s(v, 10))) || falha('Backup com data inválida.');
    const config = { p1: s(b.config.p1, 30).trim(), p2: s(b.config.p2, 30).trim(), app: s(b.config.app, 40).trim() };
    if (!config.p1 || !config.p2) falha('Backup sem os nomes das pessoas.');
    const vistos = new Set(), unico = v => vistos.has(v) ? falha('Backup com registros repetidos.') : (vistos.add(v), v);
    const partes = new Set();
    const dividas = b.dividas.map(d => {
      const o = { id: unico(id(d.id)), descricao: s(d.descricao, 80).trim(), devedor: d.devedor, total: d.total, tipo: d.tipo === 'parcelado' ? 'parcelado' : 'unico',
        data: dia(d.data), obs: s(d.obs, 300), parcelas: (Array.isArray(d.parcelas) ? d.parcelas : []).map(p => ({ id: id(p.id), valor: p.valor, mes: s(p.mes, 7) })),
        criado: Number(d.criado) || 0, demo: d.demo === true, excluida: d.excluida === true, excluidaEm: Number(d.excluidaEm) || 0 };
      const e = erroDivida(o); if (e) falha('Backup com lançamento inválido (' + (o.descricao || 'sem descrição') + '): ' + e);
      o.parcelas.forEach(p => { const k = o.id + '|' + p.id; if (partes.has(k)) falha('Backup com parcelas repetidas.'); partes.add(k); });
      return o;
    });
    const pagamentos = b.pagamentos.map(p => {
      const o = { id: unico(id(p.id)), tipo: p.tipo === 'acerto' ? 'acerto' : 'pagamento', data: dia(p.data), quem: p.quem, obs: s(p.obs, 300), valor: p.valor, mes: s(p.mes, 7),
        itens: (Array.isArray(p.itens) ? p.itens : []).map(i => ({ divida: id(i.divida), parcela: id(i.parcela), valor: i.valor })),
        criado: Number(p.criado) || 0, demo: p.demo === true, estornado: p.estornado === true, estornadoEm: Number(p.estornadoEm) || 0 };
      if (![0, 1, 2].includes(o.quem) || !Number.isSafeInteger(o.valor) || o.valor < 0 || !o.itens.length ||
        o.itens.some(i => !Number.isSafeInteger(i.valor) || i.valor <= 0 || !partes.has(i.divida + '|' + i.parcela))) falha('Backup com pagamento inválido.');
      return o;
    });
    return { config, dividas, pagamentos };
  }

  function csv(cab, regs) {
    const cel = v => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return /[";\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return '\ufeff' + [cab, ...regs].map(l => l.map(cel).join(';')).join('\r\n') + '\r\n';
  }

  // Exemplos relativos ao mês atual
  function exemplos(agora = new Date()) {
    const h = hoje(agora), m = h.slice(0, 7), ant = somaMes(m, -1), prox = somaMes(m, 1), dividas = [], pagamentos = [];
    const add = (id, descricao, devedor, total, mes, n, data, obs = '') => dividas.push({ id: 'demo-' + id, descricao, devedor, total, tipo: n > 1 ? 'parcelado' : 'unico', data, obs,
      parcelas: dividir(total, n).map((valor, i) => ({ id: 'p' + (i + 1), valor, mes: somaMes(mes, i) })), criado: agora.getTime(), demo: true, excluida: false, excluidaEm: 0 });
    add('restaurante', 'Restaurante', 1, 15000, m, 1, m + '-01');
    add('combustivel', 'Combustível', 2, 8000, m, 1, m + '-01');
    add('hotel', 'Hotel', 1, 20000, m, 1, m + '-01');
    add('mercado', 'Mercado', 2, 7000, m, 1, m + '-01');
    add('viagem', 'Viagem', 1, 120000, prox, 4, m + '-01', 'Passagens e hospedagem');
    add('presente', 'Presente de aniversário', 2, 24000, ant, 1, ant + '-10');
    add('farmacia', 'Farmácia', 1, 12000, ant, 1, ant + '-12');
    const pag = (id, div, quem, valor, dia, obs) => pagamentos.push({ id: 'demo-pg-' + id, tipo: 'pagamento', data: ant + '-' + dia, quem, valor, obs, mes: ant,
      itens: [{ divida: 'demo-' + div, parcela: 'p1', valor }], criado: agora.getTime(), demo: true, estornado: false, estornadoEm: 0 });
    pag('presente', 'presente', 2, 24000, '20', 'Pix');
    pag('farmacia', 'farmacia', 1, 5000, '22', 'Primeira parte');
    return { dividas, pagamentos };
  }

  return { MESES, lerValor, numero, reais, dividir, mesValido, somaMes, nomeMes, mesAno, hoje, dataBR, lerData, pagos, linhas, resumo, resumoMes, erroDivida, repetida, lerBackup, csv, exemplos };
})();
if (typeof module !== 'undefined') module.exports = Calc;
