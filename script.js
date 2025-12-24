// Sistema de Tabs
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const tabId = btn.dataset.tab

    // Remover active de todas as tabs
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"))
    document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"))

    // Adicionar active na tab clicada
    btn.classList.add("active")
    document.getElementById(tabId).classList.add("active")
  })
})



// Formatação de moeda
function formatarMoeda(valor) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(valor)
}

// CUSTOS FIXOS
document.getElementById("form-custo-fixo").addEventListener("submit", async (e) => {
  e.preventDefault()

  const data = {
    tipo: document.getElementById("tipo-custo").value,
    compromisso: document.getElementById("compromisso").value,
    vencimento: document.getElementById("vencimento").value,
    valor: document.getElementById("valor-custo").value,
  }

  const response = await fetch("/api/custos-fixos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  })

  if (response.ok) {
    e.target.reset()
    carregarCustosFixos()
  }
})

async function carregarCustosFixos() {
  const response = await fetch("/api/custos-fixos")
  const custos = await response.json()

  const lista = document.getElementById("lista-custos-fixos")
  lista.innerHTML = ""

  custos.forEach((custo) => {
    const item = document.createElement("div")
    item.className = "item"
    item.innerHTML = `
            <div class="item-info">
                <strong>${custo.compromisso}</strong>
                <span>${custo.tipo.toUpperCase()} • Vencimento: dia ${custo.vencimento} • ${formatarMoeda(custo.valor)}</span>
            </div>
            <div style="display: flex; gap: 8px;">
                <button class="btn btn-warning" onclick="editarCustoFixo(${custo.id}, '${custo.tipo}', '${custo.compromisso}', ${custo.vencimento}, ${custo.valor})">Editar</button>
                <button class="btn btn-danger" onclick="deletarCustoFixo(${custo.id})">Remover</button>
            </div>
        `
    lista.appendChild(item)
  })

  // Atualizar totais
  const responseCasa = await fetch("/api/custos-fixos/total?tipo=casa")
  const dataCasa = await responseCasa.json()
  document.getElementById("total-casa").textContent = formatarMoeda(dataCasa.total)

  const responseLoja = await fetch("/api/custos-fixos/total?tipo=loja")
  const dataLoja = await responseLoja.json()
  document.getElementById("total-loja").textContent = formatarMoeda(dataLoja.total)
}

async function editarCustoFixo(id, tipo, compromisso, vencimento, valor) {
  document.getElementById("tipo-custo").value = tipo
  document.getElementById("compromisso").value = compromisso
  document.getElementById("vencimento").value = vencimento
  document.getElementById("valor-custo").value = valor

  const form = document.getElementById("form-custo-fixo")
  form.onsubmit = async (e) => {
    e.preventDefault()

    const data = {
      tipo: document.getElementById("tipo-custo").value,
      compromisso: document.getElementById("compromisso").value,
      vencimento: document.getElementById("vencimento").value,
      valor: document.getElementById("valor-custo").value,
    }

    await fetch(`/api/custos-fixos/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })

    e.target.reset()
    carregarCustosFixos()

    // Restaurar comportamento original do form
    form.onsubmit = async (e) => {
      e.preventDefault()
      const data = {
        tipo: document.getElementById("tipo-custo").value,
        compromisso: document.getElementById("compromisso").value,
        vencimento: document.getElementById("vencimento").value,
        valor: document.getElementById("valor-custo").value,
      }
      await fetch("/api/custos-fixos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      e.target.reset()
      carregarCustosFixos()
    }
  }
}

async function deletarCustoFixo(id) {
  if (confirm("Tem certeza que deseja remover este custo fixo?")) {
    await fetch(`/api/custos-fixos/${id}`, { method: "DELETE" })
    carregarCustosFixos()
  }
}

// CUSTOS OPERACIONAIS
document.getElementById("form-custo-operacional").addEventListener("submit", async (e) => {
  e.preventDefault()

  const data = {
    data: document.getElementById("data-operacional").value,
    origem: document.getElementById("origem-operacional").value,
    valor: document.getElementById("valor-operacional").value,
  }

  const response = await fetch("/api/custos-operacionais", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  })

  if (response.ok) {
    e.target.reset()
    carregarCustosOperacionais()
  }
})

async function carregarCustosOperacionais() {
  const response = await fetch("/api/custos-operacionais")
  const custos = await response.json()

  const lista = document.getElementById("lista-custos-operacionais")
  lista.innerHTML = ""

  // Agrupar por semana
  const porSemana = {}
  custos.forEach((custo) => {
    if (!porSemana[custo.semana]) {
      porSemana[custo.semana] = []
    }
    porSemana[custo.semana].push(custo)
  })

  Object.keys(porSemana)
    .sort()
    .forEach((semana) => {
      const titulo = document.createElement("h4")
      titulo.textContent = `Semana ${semana}`
      titulo.style.marginTop = "20px"
      titulo.style.color = "#495057"
      lista.appendChild(titulo)

      porSemana[semana].forEach((custo) => {
        const item = document.createElement("div")
        item.className = "item"
        item.innerHTML = `
                <div class="item-info">
                    <strong>${custo.origem}</strong>
                    <span>Dia ${custo.data} • ${formatarMoeda(custo.valor)}</span>
                </div>
                <div style="display: flex; gap: 8px;">
                    <button class="btn btn-warning" onclick="editarCustoOperacional(${custo.id}, ${custo.data}, '${custo.origem}', ${custo.valor})">Editar</button>
                    <button class="btn btn-danger" onclick="deletarCustoOperacional(${custo.id})">Remover</button>
                </div>
            `
        lista.appendChild(item)
      })
    })
}

async function editarCustoOperacional(id, data, origem, valor) {
  document.getElementById("data-operacional").value = data
  document.getElementById("origem-operacional").value = origem
  document.getElementById("valor-operacional").value = valor

  const form = document.getElementById("form-custo-operacional")
  form.onsubmit = async (e) => {
    e.preventDefault()

    const data = {
      data: document.getElementById("data-operacional").value,
      origem: document.getElementById("origem-operacional").value,
      valor: document.getElementById("valor-operacional").value,
    }

    await fetch(`/api/custos-operacionais/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })

    e.target.reset()
    carregarCustosOperacionais()

    // Restaurar comportamento original
    form.onsubmit = async (e) => {
      e.preventDefault()
      const data = {
        data: document.getElementById("data-operacional").value,
        origem: document.getElementById("origem-operacional").value,
        valor: document.getElementById("valor-operacional").value,
      }
      await fetch("/api/custos-operacionais", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      e.target.reset()
      carregarCustosOperacionais()
    }
  }
}

async function deletarCustoOperacional(id) {
  if (confirm("Tem certeza que deseja remover este custo operacional?")) {
    await fetch(`/api/custos-operacionais/${id}`, { method: "DELETE" })
    carregarCustosOperacionais()
  }
}

// VENDAS SEMANAIS
document.getElementById("form-venda").addEventListener("submit", async (e) => {
  e.preventDefault()

  const data = {
    semana: document.getElementById("semana-venda").value,
    quantidade: document.getElementById("quantidade-venda").value,
    valor_bruto: document.getElementById("valor-bruto-venda").value,
    custo: document.getElementById("custo-venda").value,
  }

  const response = await fetch("/api/vendas", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  })

  if (response.ok) {
    e.target.reset()
    carregarVendas()
  }
})

async function carregarVendas() {
  const response = await fetch("/api/vendas")
  const vendas = await response.json()

  const lista = document.getElementById("lista-vendas")
  lista.innerHTML = ""

  vendas.forEach((venda) => {
    const item = document.createElement("div")
    item.className = "item"
    item.innerHTML = `
            <div class="item-info">
                <strong>Semana ${venda.semana}</strong>
                <span>${venda.quantidade} vendas • Bruto: ${formatarMoeda(venda.valor_bruto)} • Custo: ${formatarMoeda(venda.custo)} • <strong style="color: #38ef7d">Lucro: ${formatarMoeda(venda.lucro)}</strong></span>
            </div>
            <div style="display: flex; gap: 8px;">
                <button class="btn btn-warning" onclick="editarVenda(${venda.id}, '${venda.semana}', ${venda.quantidade}, ${venda.valor_bruto}, ${venda.custo})">Editar</button>
                <button class="btn btn-danger" onclick="deletarVenda(${venda.id})">Remover</button>
            </div>
        `
    lista.appendChild(item)
  })

  // Atualizar totais
  const responseTotal = await fetch("/api/vendas/total")
  const dataTotal = await responseTotal.json()
  document.getElementById("total-vendido").textContent = formatarMoeda(dataTotal.total_bruto)
  document.getElementById("total-lucro").textContent = formatarMoeda(dataTotal.total_lucro)
}

async function editarVenda(id, semana, quantidade, valor_bruto, custo) {
  document.getElementById("semana-venda").value = semana
  document.getElementById("quantidade-venda").value = quantidade
  document.getElementById("valor-bruto-venda").value = valor_bruto
  document.getElementById("custo-venda").value = custo

  const form = document.getElementById("form-venda")
  form.onsubmit = async (e) => {
    e.preventDefault()

    const data = {
      semana: document.getElementById("semana-venda").value,
      quantidade: document.getElementById("quantidade-venda").value,
      valor_bruto: document.getElementById("valor-bruto-venda").value,
      custo: document.getElementById("custo-venda").value,
    }

    await fetch(`/api/vendas/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })

    e.target.reset()
    carregarVendas()

    // Restaurar comportamento original
    form.onsubmit = async (e) => {
      e.preventDefault()
      const data = {
        semana: document.getElementById("semana-venda").value,
        quantidade: document.getElementById("quantidade-venda").value,
        valor_bruto: document.getElementById("valor-bruto-venda").value,
        custo: document.getElementById("custo-venda").value,
      }
      await fetch("/api/vendas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      e.target.reset()
      carregarVendas()
    }
  }
}

async function deletarVenda(id) {
  if (confirm("Tem certeza que deseja remover esta venda?")) {
    await fetch(`/api/vendas/${id}`, { method: "DELETE" })
    carregarVendas()
  }
}

// VENDAS DIÁRIAS
document.getElementById("form-venda-diaria").addEventListener("submit", async (e) => {
  e.preventDefault()

  const data = {
    dia: document.getElementById("dia-venda").value,
    quantidade: document.getElementById("quantidade-venda-diaria").value,
    valor_bruto: document.getElementById("valor-bruto-venda-diaria").value,
    custo: document.getElementById("custo-venda-diaria").value,
  }

  const response = await fetch("/api/vendas-diarias", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  })

  if (response.ok) {
    e.target.reset()
    carregarVendasDiarias()
  }
})

async function carregarVendasDiarias() {
  const response = await fetch("/api/vendas-diarias")
  const vendas = await response.json()

  const lista = document.getElementById("lista-vendas-diarias")
  lista.innerHTML = ""

  // Ordenar por dia
  vendas.sort((a, b) => a.dia - b.dia)

  vendas.forEach((venda) => {
    const item = document.createElement("div")
    item.className = "item"
    item.innerHTML = `
            <div class="item-info">
                <strong>Dia ${venda.dia}</strong>
                <span>${venda.quantidade} vendas • Bruto: ${formatarMoeda(venda.valor_bruto)} • Custo: ${formatarMoeda(venda.custo)} • <strong style="color: #38ef7d">Lucro: ${formatarMoeda(venda.lucro)}</strong></span>
            </div>
            <div style="display: flex; gap: 8px;">
                <button class="btn btn-warning" onclick="editarVendaDiaria(${venda.id}, ${venda.dia}, ${venda.quantidade}, ${venda.valor_bruto}, ${venda.custo})">Editar</button>
                <button class="btn btn-danger" onclick="deletarVendaDiaria(${venda.id})">Remover</button>
            </div>
        `
    lista.appendChild(item)
  })

  // Atualizar totais
  const responseTotal = await fetch("/api/vendas-diarias/total")
  const dataTotal = await responseTotal.json()
  document.getElementById("total-vendido-diario").textContent = formatarMoeda(dataTotal.total_bruto)
  document.getElementById("total-lucro-diario").textContent = formatarMoeda(dataTotal.total_lucro)
}

async function editarVendaDiaria(id, dia, quantidade, valor_bruto, custo) {
  document.getElementById("dia-venda").value = dia
  document.getElementById("quantidade-venda-diaria").value = quantidade
  document.getElementById("valor-bruto-venda-diaria").value = valor_bruto
  document.getElementById("custo-venda-diaria").value = custo

  const form = document.getElementById("form-venda-diaria")
  form.onsubmit = async (e) => {
    e.preventDefault()

    const data = {
      dia: document.getElementById("dia-venda").value,
      quantidade: document.getElementById("quantidade-venda-diaria").value,
      valor_bruto: document.getElementById("valor-bruto-venda-diaria").value,
      custo: document.getElementById("custo-venda-diaria").value,
    }

    await fetch(`/api/vendas-diarias/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })

    e.target.reset()
    carregarVendasDiarias()

    // Restaurar comportamento original
    form.onsubmit = async (e) => {
      e.preventDefault()
      const data = {
        dia: document.getElementById("dia-venda").value,
        quantidade: document.getElementById("quantidade-venda-diaria").value,
        valor_bruto: document.getElementById("valor-bruto-venda-diaria").value,
        custo: document.getElementById("custo-venda-diaria").value,
      }
      await fetch("/api/vendas-diarias", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      e.target.reset()
      carregarVendasDiarias()
    }
  }
}

async function deletarVendaDiaria(id) {
  if (confirm("Tem certeza que deseja remover esta venda diária?")) {
    await fetch(`/api/vendas-diarias/${id}`, { method: "DELETE" })
    carregarVendasDiarias()
  }
}

// PRÓ-LABORE
document.getElementById("form-prolabore").addEventListener("submit", async (e) => {
  e.preventDefault()

  const data = {
    semana: document.getElementById("semana-prolabore").value,
    valor_bruto: document.getElementById("valor-bruto-prolabore").value,
    valor_investimento: document.getElementById("valor-investimento").value,
  }

  const response = await fetch("/api/prolabore", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  })

  if (response.ok) {
    e.target.reset()
    carregarProlabores()
  }
})

async function carregarProlabores() {
  const response = await fetch("/api/prolabore")
  const prolabores = await response.json()

  const lista = document.getElementById("lista-prolabore")
  lista.innerHTML = ""

  prolabores.forEach((pro) => {
    const item = document.createElement("div")
    item.className = "item"
    item.innerHTML = `
            <div class="item-info">
                <strong>Semana ${pro.semana}</strong>
                <span>Bruto: ${formatarMoeda(pro.valor_bruto)} • 10%: ${formatarMoeda(pro.percentual_10)} • Investimento: ${formatarMoeda(pro.valor_investimento)} • <strong style="color: #38ef7d">Caixa: ${formatarMoeda(pro.valor_caixa)}</strong></span>
            </div>
            <div style="display: flex; gap: 8px;">
                <button class="btn btn-warning" onclick="editarProlabore(${pro.id}, '${pro.semana}', ${pro.valor_bruto}, ${pro.valor_investimento})">Editar</button>
                <button class="btn btn-danger" onclick="deletarProlabore(${pro.id})">Remover</button>
            </div>
        `
    lista.appendChild(item)
  })
}

async function editarProlabore(id, semana, valor_bruto, valor_investimento) {
  document.getElementById("semana-prolabore").value = semana
  document.getElementById("valor-bruto-prolabore").value = valor_bruto
  document.getElementById("valor-investimento").value = valor_investimento

  const form = document.getElementById("form-prolabore")
  form.onsubmit = async (e) => {
    e.preventDefault()

    const data = {
      semana: document.getElementById("semana-prolabore").value,
      valor_bruto: document.getElementById("valor-bruto-prolabore").value,
      valor_investimento: document.getElementById("valor-investimento").value,
    }

    await fetch(`/api/prolabore/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })

    e.target.reset()
    carregarProlabores()

    // Restaurar comportamento original
    form.onsubmit = async (e) => {
      e.preventDefault()
      const data = {
        semana: document.getElementById("semana-prolabore").value,
        valor_bruto: document.getElementById("valor-bruto-prolabore").value,
        valor_investimento: document.getElementById("valor-investimento").value,
      }
      await fetch("/api/prolabore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      e.target.reset()
      carregarProlabores()
    }
  }
}

async function deletarProlabore(id) {
  if (confirm("Tem certeza que deseja remover este pró-labore?")) {
    await fetch(`/api/prolabore/${id}`, { method: "DELETE" })
    carregarProlabores()
  }
}

// FECHAMENTO DIÁRIO
async function consultarFechamentoDiario() {
  const dia = document.getElementById("dia-fechamento").value
  if (!dia) {
    alert("Por favor, selecione um dia!")
    return
  }

  const response = await fetch(`/api/fechamento-diario/${dia}`)
  const fechamento = await response.json()

  const resultado = document.getElementById("resultado-fechamento-diario")
  resultado.innerHTML = `
        <h4>Fechamento Diário - Dia ${fechamento.dia}</h4>
        <p>Total Vendido: <strong>${formatarMoeda(fechamento.total_vendido)}</strong></p>
        <p>Total de Custos: <strong>${formatarMoeda(fechamento.total_custos)}</strong></p>
        <p style="font-size: 1.3rem; margin-top: 15px; border-top: 2px solid rgba(255,255,255,0.3); padding-top: 15px;">
            Lucro Líquido: <strong>${formatarMoeda(fechamento.lucro_liquido)}</strong>
        </p>
    `
}

async function salvarFechamentoDiario() {
  const dia = document.getElementById("dia-fechamento").value
  if (!dia) {
    alert("Por favor, selecione um dia!")
    return
  }

  const response = await fetch(`/api/fechamento-diario/${dia}`, {
    method: "POST",
  })

  if (response.ok) {
    alert("Fechamento diário salvo com sucesso!")
    carregarFechamentosDiarios()
    consultarFechamentoDiario()
  }
}

async function carregarFechamentosDiarios() {
  const response = await fetch("/api/fechamentos-diarios")
  const fechamentos = await response.json()

  const lista = document.getElementById("lista-fechamentos-diarios")
  lista.innerHTML = ""

  fechamentos.forEach((fechamento) => {
    const item = document.createElement("div")
    item.className = "item"
    item.innerHTML = `
            <div class="item-info">
                <strong>Dia ${fechamento.dia}</strong>
                <span>Vendido: ${formatarMoeda(fechamento.total_vendido)} • Custos: ${formatarMoeda(fechamento.total_custos)} • <strong style="color: #38ef7d">Lucro: ${formatarMoeda(fechamento.lucro_liquido)}</strong></span>
            </div>
        `
    lista.appendChild(item)
  })
}

// FECHAMENTO SEMANAL
async function consultarFechamento() {
  const semana = document.getElementById("semana-fechamento").value
  const response = await fetch(`/api/fechamento/${semana}`)
  const fechamento = await response.json()

  const resultado = document.getElementById("resultado-fechamento")
  resultado.innerHTML = `
        <h4>Fechamento da Semana ${fechamento.semana}</h4>
        <p>Total Vendido: <strong>${formatarMoeda(fechamento.total_vendido)}</strong></p>
        <p>Custos Operacionais: <strong>${formatarMoeda(fechamento.total_custos_operacionais)}</strong></p>
        <p>Custos Fixos: <strong>${formatarMoeda(fechamento.total_custos_fixos)}</strong></p>
        <p>Total de Custos: <strong>${formatarMoeda(fechamento.total_custos)}</strong></p>
        <p style="font-size: 1.3rem; margin-top: 15px; border-top: 2px solid rgba(255,255,255,0.3); padding-top: 15px;">
            Lucro Líquido: <strong>${formatarMoeda(fechamento.lucro_liquido)}</strong>
        </p>
        <hr style="margin: 20px 0; border: 1px solid rgba(255,255,255,0.3);">
        <h4>Pró-labore</h4>
        <p>10% para Investimento: <strong>${formatarMoeda(fechamento.prolabore_10)}</strong></p>
        <p>Valor Investimento: <strong>${formatarMoeda(fechamento.valor_investimento)}</strong></p>
        <p>Valor em Caixa: <strong>${formatarMoeda(fechamento.valor_caixa)}</strong></p>
    `
}

async function salvarFechamento() {
  const semana = document.getElementById("semana-fechamento").value
  const response = await fetch(`/api/fechamento/${semana}`, {
    method: "POST",
  })

  if (response.ok) {
    alert("Fechamento salvo com sucesso!")
    carregarFechamentos()
    consultarFechamento()
  }
}

async function carregarFechamentos() {
  const response = await fetch("/api/fechamentos")
  const fechamentos = await response.json()

  const lista = document.getElementById("lista-fechamentos")
  lista.innerHTML = ""

  fechamentos.forEach((fechamento) => {
    const item = document.createElement("div")
    item.className = "item"
    item.innerHTML = `
            <div class="item-info">
                <strong>Semana ${fechamento.semana}</strong>
                <span>Vendido: ${formatarMoeda(fechamento.total_vendido)} • Custos: ${formatarMoeda(fechamento.total_custos)} • <strong style="color: #38ef7d">Lucro: ${formatarMoeda(fechamento.lucro_liquido)}</strong></span>
            </div>
            <div style="display: flex; gap: 8px;">
                <button class="btn btn-primary" onclick="exportarFechamentoPDFIndividual('${fechamento.semana}')">📄 PDF</button>
                <button class="btn btn-danger" onclick="deletarFechamento('${fechamento.semana}')">Remover</button>
            </div>
        `
    lista.appendChild(item)
  })
}

async function deletarFechamento(semana) {
  if (confirm(`Tem certeza que deseja remover o fechamento da semana ${semana}?`)) {
    await fetch(`/api/fechamentos/${semana}`, { method: "DELETE" })
    carregarFechamentos()
  }
}

async function exportarFechamentosPDF() {
  // Verificar se jsPDF está disponível
  if (typeof window.jspdf === "undefined") {
    alert("Erro: Biblioteca jsPDF não carregada. Verifique sua conexão com a internet.")
    return
  }

  const { jsPDF } = window.jspdf

  // Buscar fechamentos salvos
  try {
    const response = await fetch("/api/fechamentos")
    const fechamentos = await response.json()

    if (fechamentos.length === 0) {
      alert("Não há fechamentos salvos para exportar!")
      return
    }

    // Criar novo documento PDF
    const doc = new jsPDF()

    // Título do documento
    doc.setFontSize(18)
    doc.setFont(undefined, "bold")
    doc.text("Sistema Financeiro", 105, 20, { align: "center" })

    doc.setFontSize(14)
    doc.text("Relatório de Fechamentos Semanais", 105, 28, { align: "center" })

    // Data de geração
    doc.setFontSize(10)
    doc.setFont(undefined, "normal")
    const dataAtual = new Date().toLocaleDateString("pt-BR")
    doc.text(`Gerado em: ${dataAtual}`, 105, 35, { align: "center" })

    // Linha separadora
    doc.setLineWidth(0.5)
    doc.line(20, 40, 190, 40)

    let yPosition = 50

    // Iterar pelos fechamentos
    fechamentos.forEach((fechamento, index) => {
      // Verificar se precisa adicionar nova página
      if (yPosition > 250) {
        doc.addPage()
        yPosition = 20
      }

      // Título da semana
      doc.setFontSize(12)
      doc.setFont(undefined, "bold")
      doc.text(`Semana ${fechamento.semana}`, 20, yPosition)
      yPosition += 8

      // Dados do fechamento
      doc.setFontSize(10)
      doc.setFont(undefined, "normal")

      doc.text("Total Vendido:", 25, yPosition)
      doc.text(`R$ ${Number.parseFloat(fechamento.total_vendido).toFixed(2)}`, 80, yPosition)
      yPosition += 6

      doc.text("Custos Operacionais:", 25, yPosition)
      doc.text(`R$ ${Number.parseFloat(fechamento.total_custos_operacionais).toFixed(2)}`, 80, yPosition)
      yPosition += 6

      doc.text("Custos Fixos:", 25, yPosition)
      doc.text(`R$ ${Number.parseFloat(fechamento.total_custos_fixos).toFixed(2)}`, 80, yPosition)
      yPosition += 6

      doc.text("Total de Custos:", 25, yPosition)
      doc.text(`R$ ${Number.parseFloat(fechamento.total_custos).toFixed(2)}`, 80, yPosition)
      yPosition += 6

      // Lucro Líquido (destacado)
      doc.setFont(undefined, "bold")
      doc.text("Lucro Líquido:", 25, yPosition)
      doc.text(`R$ ${Number.parseFloat(fechamento.lucro_liquido).toFixed(2)}`, 80, yPosition)
      yPosition += 8

      doc.setFont(undefined, "normal")
      doc.text("Pró-labore 10%:", 25, yPosition)
      doc.text(`R$ ${Number.parseFloat(fechamento.prolabore_10).toFixed(2)}`, 80, yPosition)
      yPosition += 6

      doc.text("Valor Investimento:", 25, yPosition)
      doc.text(`R$ ${Number.parseFloat(fechamento.valor_investimento).toFixed(2)}`, 80, yPosition)
      yPosition += 6

      doc.text("Valor Caixa:", 25, yPosition)
      doc.text(`R$ ${Number.parseFloat(fechamento.valor_caixa).toFixed(2)}`, 80, yPosition)
      yPosition += 10

      // Linha separadora entre fechamentos
      if (index < fechamentos.length - 1) {
        doc.setLineWidth(0.3)
        doc.line(20, yPosition, 190, yPosition)
        yPosition += 10
      }
    })

    // Adicionar resumo total na última página
    if (yPosition > 220) {
      doc.addPage()
      yPosition = 20
    }

    yPosition += 10
    doc.setLineWidth(0.5)
    doc.line(20, yPosition, 190, yPosition)
    yPosition += 10

    doc.setFontSize(14)
    doc.setFont(undefined, "bold")
    doc.text("RESUMO GERAL", 105, yPosition, { align: "center" })
    yPosition += 10

    // Calcular totais
    const totalVendido = fechamentos.reduce((sum, f) => sum + Number.parseFloat(f.total_vendido), 0)
    const totalCustos = fechamentos.reduce((sum, f) => sum + Number.parseFloat(f.total_custos), 0)
    const totalLucro = fechamentos.reduce((sum, f) => sum + Number.parseFloat(f.lucro_liquido), 0)

    doc.setFontSize(11)
    doc.setFont(undefined, "normal")
    doc.text("Total Vendido:", 25, yPosition)
    doc.text(`R$ ${totalVendido.toFixed(2)}`, 80, yPosition)
    yPosition += 7

    doc.text("Total Custos:", 25, yPosition)
    doc.text(`R$ ${totalCustos.toFixed(2)}`, 80, yPosition)
    yPosition += 7

    doc.setFont(undefined, "bold")
    doc.text("Lucro Total:", 25, yPosition)
    doc.text(`R$ ${totalLucro.toFixed(2)}`, 80, yPosition)

    // Salvar o PDF
    
    const nomeArquivo = `fechamentos_semanais_${new Date().toISOString().split("T")[0]}.pdf`
    doc.save(nomeArquivo)

    alert("PDF exportado com sucesso!")
  } catch (error) {
    console.error("Erro ao exportar PDF:", error)
    alert("Erro ao exportar PDF. Verifique o console para mais detalhes.")
  }
}

async function exportarFechamentoPDFIndividual(semana) {
  // Verificar se jsPDF está disponível
  if (typeof window.jspdf === "undefined") {
    alert("Erro: Biblioteca jsPDF não carregada. Verifique sua conexão com a internet.")
    return
  }

  const { jsPDF } = window.jspdf

  try {
    // Buscar dados do fechamento específico
    const response = await fetch(`/api/fechamentos/${semana}`)
    const fechamento = await response.json()

    if (!fechamento) {
      alert("Fechamento não encontrado!")
      return
    }

    // Criar novo documento PDF
    const doc = new jsPDF()

    // Título do documento
    doc.setFontSize(18)
    doc.setFont(undefined, "bold")
    doc.text("Sistema Financeiro", 105, 20, { align: "center" })

    doc.setFontSize(14)
    doc.text(`Fechamento Semanal - Semana ${fechamento.semana}`, 105, 28, { align: "center" })

    // Data de geração
    doc.setFontSize(10)
    doc.setFont(undefined, "normal")
    const dataAtual = new Date().toLocaleDateString("pt-BR")
    const horaAtual = new Date().toLocaleTimeString("pt-BR")
    doc.text(`Gerado em: ${dataAtual} às ${horaAtual}`, 105, 35, { align: "center" })

    // Linha separadora
    doc.setLineWidth(0.5)
    doc.line(20, 45, 190, 45)

    let yPosition = 60

    // Seção de Vendas
    doc.setFontSize(14)
    doc.setFont(undefined, "bold")
    doc.setTextColor(102, 126, 234) // Cor roxa do sistema
    doc.text("Vendas", 20, yPosition)
    doc.setTextColor(0, 0, 0) // Volta ao preto
    yPosition += 10

    doc.setFontSize(11)
    doc.setFont(undefined, "normal")
    doc.text("Total Vendido:", 25, yPosition)
    doc.setFont(undefined, "bold")
    doc.text(`R$ ${Number.parseFloat(fechamento.total_vendido).toFixed(2)}`, 150, yPosition, { align: "right" })
    yPosition += 12

    // Seção de Custos
    doc.setFontSize(14)
    doc.setFont(undefined, "bold")
    doc.setTextColor(102, 126, 234)
    doc.text("Custos", 20, yPosition)
    doc.setTextColor(0, 0, 0)
    yPosition += 10

    doc.setFontSize(11)
    doc.setFont(undefined, "normal")

    doc.text("Custos Operacionais:", 25, yPosition)
    doc.text(`R$ ${Number.parseFloat(fechamento.total_custos_operacionais).toFixed(2)}`, 150, yPosition, {
      align: "right",
    })
    yPosition += 7

    doc.text("Custos Fixos:", 25, yPosition)
    doc.text(`R$ ${Number.parseFloat(fechamento.total_custos_fixos).toFixed(2)}`, 150, yPosition, { align: "right" })
    yPosition += 7

    doc.setFont(undefined, "bold")
    doc.text("Total de Custos:", 25, yPosition)
    doc.text(`R$ ${Number.parseFloat(fechamento.total_custos).toFixed(2)}`, 150, yPosition, { align: "right" })
    yPosition += 15

    // Linha separadora
    doc.setLineWidth(1)
    doc.line(20, yPosition, 190, yPosition)
    yPosition += 12

    // Lucro Líquido (destaque)
    doc.setFontSize(16)
    doc.setFont(undefined, "bold")
    doc.setTextColor(56, 239, 125) // Verde
    doc.text("Lucro Líquido:", 25, yPosition)
    doc.text(`R$ ${Number.parseFloat(fechamento.lucro_liquido).toFixed(2)}`, 150, yPosition, { align: "right" })
    doc.setTextColor(0, 0, 0)
    yPosition += 20

    // Linha separadora
    doc.setLineWidth(0.5)
    doc.line(20, yPosition, 190, yPosition)
    yPosition += 12

    // Seção Pró-labore
    doc.setFontSize(14)
    doc.setFont(undefined, "bold")
    doc.setTextColor(102, 126, 234)
    doc.text("Pró-labore", 20, yPosition)
    doc.setTextColor(0, 0, 0)
    yPosition += 10

    doc.setFontSize(11)
    doc.setFont(undefined, "normal")

    doc.text("10% para Investimento:", 25, yPosition)
    doc.text(`R$ ${Number.parseFloat(fechamento.prolabore_10).toFixed(2)}`, 150, yPosition, { align: "right" })
    yPosition += 7

    doc.text("Valor Investimento:", 25, yPosition)
    doc.text(`R$ ${Number.parseFloat(fechamento.valor_investimento).toFixed(2)}`, 150, yPosition, { align: "right" })
    yPosition += 7

    doc.setFont(undefined, "bold")
    doc.text("Valor em Caixa:", 25, yPosition)
    doc.text(`R$ ${Number.parseFloat(fechamento.valor_caixa).toFixed(2)}`, 150, yPosition, { align: "right" })

    // Rodapé
    doc.setFontSize(8)
    doc.setFont(undefined, "normal")
    doc.setTextColor(128, 128, 128)
    doc.text("Documento gerado automaticamente pelo Sistema Financeiro", 105, 280, { align: "center" })

    // Salvar o PDF
    const nomeArquivo = `fechamento_semana_${semana.replace("-", "_")}_${new Date().toISOString().split("T")[0]}.pdf`
    doc.save(nomeArquivo)

    alert(`PDF da semana ${semana} exportado com sucesso!`)
  } catch (error) {
    console.error("Erro ao exportar PDF individual:", error)
    alert("Erro ao exportar PDF. Verifique o console para mais detalhes.")
  }
}

// RESUMO MENSAL
async function carregarResumoMensal() {
  const response = await fetch("/api/resumo-mensal")
  const resumo = await response.json()

  const container = document.getElementById("resumo-mensal")
  container.innerHTML = `
        <div class="resumo-grid">
            <div class="resumo-item">
                <h4>Custos Fixos Casa</h4>
                <p>${formatarMoeda(resumo.custos_fixos_casa)}</p>
            </div>
            <div class="resumo-item">
                <h4>Custos Fixos Loja</h4>
                <p>${formatarMoeda(resumo.custos_fixos_loja)}</p>
            </div>
            <div class="resumo-item">
                <h4>Custos Operacionais</h4>
                <p>${formatarMoeda(resumo.custos_operacionais)}</p>
            </div>
            <div class="resumo-item">
                <h4>Vendas Semanais</h4>
                <p>${formatarMoeda(resumo.total_vendas)}</p>
            </div>
            <div class="resumo-item">
                <h4>Vendas Diárias</h4>
                <p>${formatarMoeda(resumo.total_vendas_diarias)}</p>
            </div>
            <div class="resumo-item">
                <h4>Lucro Vendas Semanais</h4>
                <p>${formatarMoeda(resumo.lucro_vendas)}</p>
            </div>
            <div class="resumo-item">
                <h4>Lucro Vendas Diárias</h4>
                <p>${formatarMoeda(resumo.lucro_vendas_diarias)}</p>
            </div>
            <div class="resumo-item">
                <h4>Pró-labore Total</h4>
                <p>${formatarMoeda(resumo.total_prolabore)}</p>
            </div>
            <div class="resumo-item">
                <h4>Total Investimento</h4>
                <p>${formatarMoeda(resumo.total_investimento)}</p>
            </div>
            <div class="resumo-item">
                <h4>Total 10%</h4>
                <p>${formatarMoeda(resumo.total_10_porcento)}</p>
            </div>
            <div class="resumo-item" style="grid-column: 1 / -1; background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);">
                <h4>Saldo Final</h4>
                <p style="font-size: 2.5rem;">${formatarMoeda(resumo.saldo_final)}</p>
            </div>
        </div>
    `
}

// Carregar dados ao iniciar
window.addEventListener("DOMContentLoaded", () => {
  carregarCustosFixos()
  carregarCustosOperacionais()
  carregarVendas()
  carregarVendasDiarias()
  carregarProlabores()
  carregarFechamentos()
  carregarFechamentosDiarios()
})
