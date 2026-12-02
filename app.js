class MinHeap {
  constructor() {
    this.itens = [];
  }

  estaVazio() {
    return this.itens.length === 0;
  }

  adicionar(cidade, custo) {
    this.itens.push({ cidade: cidade, custo: custo });

    let posicao = this.itens.length - 1;
    while (posicao > 0) {
      const pai = Math.floor((posicao - 1) / 2);
      if (this.itens[pai].custo <= this.itens[posicao].custo) break;
      this.trocar(posicao, pai);
      posicao = pai;
    }
  }

  remover() {
    const menor = this.itens[0];
    const ultimo = this.itens.pop();

    if (this.itens.length > 0) {
      this.itens[0] = ultimo;

      let posicao = 0;
      while (true) {
        const esquerda = 2 * posicao + 1;
        const direita = 2 * posicao + 2;
        let menorPosicao = posicao;

        if (esquerda < this.itens.length && this.itens[esquerda].custo < this.itens[menorPosicao].custo) {
          menorPosicao = esquerda;
        }
        if (direita < this.itens.length && this.itens[direita].custo < this.itens[menorPosicao].custo) {
          menorPosicao = direita;
        }
        if (menorPosicao === posicao) break;

        this.trocar(posicao, menorPosicao);
        posicao = menorPosicao;
      }
    }

    return menor;
  }

  trocar(a, b) {
    const temporario = this.itens[a];
    this.itens[a] = this.itens[b];
    this.itens[b] = temporario;
  }
}

class Grafo {
  constructor() {
    this.vertices = new Map();
  }

  adicionarVertice(nome, pedagio) {
    this.vertices.set(nome, { pedagio: pedagio, vizinhos: new Map() });
  }

  adicionarAresta(cidadeA, cidadeB, distancia) {
    if (!this.vertices.has(cidadeA) || !this.vertices.has(cidadeB)) return;

    this.vertices.get(cidadeA).vizinhos.set(cidadeB, distancia);
    this.vertices.get(cidadeB).vizinhos.set(cidadeA, distancia);
  }

  seed(dados) {
    for (const item of dados) {
      const nome = Object.keys(item)[0];
      this.adicionarVertice(nome, item[nome].toll);
    }

    for (const item of dados) {
      const nome = Object.keys(item)[0];
      const vizinhos = item[nome].neighbors;

      for (const vizinho in vizinhos) {
        this.adicionarAresta(nome, vizinho, vizinhos[vizinho]);
      }
    }
  }

  show() {
    const linhas = [];

    for (const [nome, dados] of this.vertices) {
      const vizinhos = [];
      for (const [vizinho, distancia] of dados.vizinhos) {
        vizinhos.push(`${vizinho} (${distancia} km)`);
      }

      const textoVizinhos = vizinhos.length > 0 ? vizinhos.join(", ") : "nenhuma capital vizinha";
      linhas.push(`${nome} (pedágio R$ ${dados.pedagio}) -> ${textoVizinhos}`);
    }

    console.log(linhas.join("\n"));
    return linhas;
  }

  custoCombustivel(distancia, precoCombustivel, autonomia) {
    const litros = distancia / autonomia;
    const valor = litros * precoCombustivel;
    return valor;
  }

  custoDoTrecho(distancia, cidadeDeChegada, precoCombustivel, autonomia) {
    const combustivel = this.custoCombustivel(distancia, precoCombustivel, autonomia);
    const pedagio = this.vertices.get(cidadeDeChegada).pedagio;
    return combustivel + pedagio;
  }

  dijkstra(origem, destino, precoCombustivel, autonomia) {
    if (!this.vertices.has(origem) || !this.vertices.has(destino)) return null;

    const custo = new Map();
    const anterior = new Map();
    const visitado = new Set();

    for (const nome of this.vertices.keys()) {
      custo.set(nome, Infinity);
      anterior.set(nome, null);
    }
    custo.set(origem, 0);

    const heap = new MinHeap();
    heap.adicionar(origem, 0);

    while (!heap.estaVazio()) {
      const atual = heap.remover().cidade;

      if (visitado.has(atual)) continue;
      visitado.add(atual);

      if (atual === destino) break;

      for (const [vizinho, distancia] of this.vertices.get(atual).vizinhos) {
        const novoCusto = custo.get(atual) + this.custoDoTrecho(distancia, vizinho, precoCombustivel, autonomia);

        if (novoCusto < custo.get(vizinho)) {
          custo.set(vizinho, novoCusto);
          anterior.set(vizinho, atual);
          heap.adicionar(vizinho, novoCusto);
        }
      }
    }

    return this.montarCaminho(destino, custo, anterior);
  }

  bellmanFord(origem, destino, precoCombustivel, autonomia) {
    if (!this.vertices.has(origem) || !this.vertices.has(destino)) return null;

    const custo = new Map();
    const anterior = new Map();

    for (const nome of this.vertices.keys()) {
      custo.set(nome, Infinity);
      anterior.set(nome, null);
    }
    custo.set(origem, 0);

    for (let i = 1; i < this.vertices.size; i++) {
      for (const [cidade, dados] of this.vertices) {
        if (custo.get(cidade) === Infinity) continue;

        for (const [vizinho, distancia] of dados.vizinhos) {
          const novoCusto = custo.get(cidade) + this.custoDoTrecho(distancia, vizinho, precoCombustivel, autonomia);

          if (novoCusto < custo.get(vizinho)) {
            custo.set(vizinho, novoCusto);
            anterior.set(vizinho, cidade);
          }
        }
      }
    }

    return this.montarCaminho(destino, custo, anterior);
  }

  montarCaminho(destino, custo, anterior) {
    if (custo.get(destino) === Infinity) return null;

    const caminho = [];
    let cidade = destino;
    while (cidade !== null) {
      caminho.unshift(cidade);
      cidade = anterior.get(cidade);
    }

    // O pedágio da cidade de chegada não entra no custo total.
    const pedagioDoDestino = this.vertices.get(destino).pedagio;
    return { caminho: caminho, custoTotal: custo.get(destino) - pedagioDoDestino };
  }

  resumoDaViagem(caminho, precoCombustivel, autonomia) {
    let distanciaTotal = 0;
    let totalCombustivel = 0;
    let totalPedagio = 0;

    for (let i = 0; i < caminho.length - 1; i++) {
      const distancia = this.vertices.get(caminho[i]).vizinhos.get(caminho[i + 1]);
      distanciaTotal += distancia;
      totalCombustivel += this.custoCombustivel(distancia, precoCombustivel, autonomia);
      // Pedágio do destino final não entra no total.
      if (i < caminho.length - 2) {
        totalPedagio += this.vertices.get(caminho[i + 1]).pedagio;
      }
    }

    return { distanciaTotal: distanciaTotal, totalCombustivel: totalCombustivel, totalPedagio: totalPedagio };
  }
}

const grafo = new Grafo();

function formatarDinheiro(valor) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatarNumero(valor, casasDecimais) {
  return valor.toLocaleString("pt-BR", {
    minimumFractionDigits: casasDecimais,
    maximumFractionDigits: casasDecimais,
  });
}

function medirTempo(algoritmo) {
  const tempoDeAquecimento = 50;
  const fimDoAquecimento = performance.now() + tempoDeAquecimento;
  while (performance.now() < fimDoAquecimento) {
    algoritmo();
  }

  const vezes = 1000;
  const inicio = performance.now();
  for (let i = 0; i < vezes; i++) {
    algoritmo();
  }
  const fim = performance.now();
  return (fim - inicio) / vezes;
}

function mostrarErro(mensagem) {
  document.getElementById("resultado").classList.add("hidden");
  const erro = document.getElementById("erro");
  erro.textContent = mensagem;
  erro.classList.remove("hidden");
  erro.scrollIntoView({ behavior: "smooth", block: "center" });
}

function preencherCapitais() {
  const origem = document.getElementById("origem");
  const destino = document.getElementById("destino");
  const capitais = Array.from(grafo.vertices.keys()).sort((a, b) => a.localeCompare(b, "pt-BR"));
  origem.innerHTML = "";
  destino.innerHTML = "";

  for (const capital of capitais) {
    origem.add(new Option(capital, capital));
    destino.add(new Option(capital, capital));
  }
  origem.value = "Porto Alegre";
  destino.value = "Manaus";
}

function mostrarGrafoNaTela() {
  const lista = document.getElementById("listaGrafo");
  lista.innerHTML = "";

  for (const [nome, dados] of grafo.vertices) {
    const card = document.createElement("div");
    card.className = "mini-card";

    const topo = document.createElement("div");
    topo.className = "mini-card-topo";

    const titulo = document.createElement("strong");
    titulo.textContent = nome;
    topo.appendChild(titulo);

    const pedagio = document.createElement("span");
    pedagio.className = "pedagio";
    pedagio.textContent = `Pedágio ${formatarDinheiro(dados.pedagio)}`;
    topo.appendChild(pedagio);
    card.appendChild(topo);

    if (dados.vizinhos.size === 0) {
      const aviso = document.createElement("p");
      aviso.className = "sem-vizinhos";
      aviso.textContent = "Nenhuma capital vizinha";
      card.appendChild(aviso);
    } else {
      const vizinhos = document.createElement("div");
      vizinhos.className = "vizinhos";

      for (const [vizinho, distancia] of dados.vizinhos) {
        const etiqueta = document.createElement("span");
        etiqueta.className = "vizinho";
        etiqueta.textContent = `${vizinho} · ${distancia.toLocaleString("pt-BR")} km`;
        vizinhos.appendChild(etiqueta);
      }
      card.appendChild(vizinhos);
    }

    lista.appendChild(card);
  }

  grafo.show();
}

function mostrarResumo(resultado, precoCombustivel, autonomia) {
  const resumo = grafo.resumoDaViagem(resultado.caminho, precoCombustivel, autonomia);

  document.getElementById("valorTotal").textContent = formatarDinheiro(resultado.custoTotal);
  document.getElementById("valorCombustivel").textContent = formatarDinheiro(resumo.totalCombustivel);
  document.getElementById("valorPedagio").textContent = formatarDinheiro(resumo.totalPedagio);
  document.getElementById("distancia").textContent = `${resumo.distanciaTotal.toLocaleString("pt-BR")} km`;
}

function mostrarCaminho(caminho, precoCombustivel, autonomia) {
  const area = document.getElementById("caminho");
  area.innerHTML = "";

  for (let i = 0; i < caminho.length; i++) {
    const cidade = caminho[i];

    const bloco = document.createElement("div");
    bloco.className = "cidade";
    bloco.textContent = cidade;

    const detalhe = document.createElement("small");
    const pedagioDaCidade = formatarDinheiro(grafo.vertices.get(cidade).pedagio);
    if (i === 0) {
      detalhe.textContent = "Partida";
    } else if (i === caminho.length - 1) {
      detalhe.textContent = "Destino";
    } else {
      detalhe.textContent = `Pedágio ${pedagioDaCidade}`;
    }
    bloco.appendChild(detalhe);
    area.appendChild(bloco);

    if (i < caminho.length - 1) {
      const distancia = grafo.vertices.get(cidade).vizinhos.get(caminho[i + 1]);
      const combustivel = grafo.custoCombustivel(distancia, precoCombustivel, autonomia);

      const seta = document.createElement("div");
      seta.className = "seta";
      seta.textContent = `${distancia.toLocaleString("pt-BR")} km →`;

      const linhaCombustivel = document.createElement("small");
      linhaCombustivel.textContent = `Combustível ${formatarDinheiro(combustivel)}`;
      seta.appendChild(linhaCombustivel);
      area.appendChild(seta);
    }
  }
}

function mostrarComparacao(tempoDijkstra, tempoBellmanFord, resultadoDijkstra, resultadoBellmanFord) {
  const maiorTempo = Math.max(tempoDijkstra, tempoBellmanFord);
  document.getElementById("barraDijkstra").style.width = `${(tempoDijkstra / maiorTempo) * 100}%`;
  document.getElementById("barraBellmanFord").style.width = `${(tempoBellmanFord / maiorTempo) * 100}%`;

  const comparacao = document.getElementById("comparacao");
  if (tempoDijkstra <= tempoBellmanFord) {
    const vezes = formatarNumero(tempoBellmanFord / tempoDijkstra, 1);
    comparacao.textContent = `O Dijkstra foi ${vezes} vezes mais rápido`;
  } else {
    const vezes = formatarNumero(tempoDijkstra / tempoBellmanFord, 1);
    comparacao.textContent = `O Bellman-Ford foi ${vezes} vezes mais rápido`;
  }

  document.getElementById("tempoDijkstra").textContent = `${formatarNumero(tempoDijkstra, 4)} ms`;
  document.getElementById("tempoBellmanFord").textContent = `${formatarNumero(tempoBellmanFord, 4)} ms`;

  const custoDijkstra = formatarDinheiro(resultadoDijkstra.custoTotal);
  const custoBellmanFord = formatarDinheiro(resultadoBellmanFord.custoTotal);
  document.getElementById("custoDijkstra").textContent = `Custo encontrado: ${custoDijkstra}`;
  document.getElementById("custoBellmanFord").textContent = `Custo encontrado: ${custoBellmanFord}`;
}

function buscarCaminho() {
  const origem = document.getElementById("origem").value;
  const destino = document.getElementById("destino").value;
  const precoCombustivel = parseFloat(document.getElementById("preco").value);
  const autonomia = parseFloat(document.getElementById("autonomia").value);

  if (!(precoCombustivel > 0)) {
    mostrarErro("Informe um preço do combustível maior que zero.");
    document.getElementById("preco").focus({ preventScroll: true });
    return;
  }

  if (!(autonomia > 0)) {
    mostrarErro("Informe uma autonomia maior que zero.");
    document.getElementById("autonomia").focus({ preventScroll: true });
    return;
  }

  if (origem === destino) {
    mostrarErro("A capital de origem e a de destino são iguais. Escolha capitais diferentes.");
    document.getElementById("destino").focus({ preventScroll: true });
    return;
  }

  const resultadoDijkstra = grafo.dijkstra(origem, destino, precoCombustivel, autonomia);

  if (resultadoDijkstra === null) {
    mostrarErro(`Rota inexistente: não existe caminho entre ${origem} e ${destino}.`);
    return;
  }

  const resultadoBellmanFord = grafo.bellmanFord(origem, destino, precoCombustivel, autonomia);
  const tempoDijkstra = medirTempo(() => grafo.dijkstra(origem, destino, precoCombustivel, autonomia));
  const tempoBellmanFord = medirTempo(() => grafo.bellmanFord(origem, destino, precoCombustivel, autonomia));

  document.getElementById("erro").classList.add("hidden");
  document.getElementById("resultado").classList.remove("hidden");

  mostrarResumo(resultadoDijkstra, precoCombustivel, autonomia);
  mostrarCaminho(resultadoDijkstra.caminho, precoCombustivel, autonomia);
  mostrarComparacao(tempoDijkstra, tempoBellmanFord, resultadoDijkstra, resultadoBellmanFord);

  document.getElementById("resultado").scrollIntoView({ behavior: "smooth", block: "start" });
  document.getElementById("tituloResultado").focus({ preventScroll: true });
}

async function iniciar() {
  try {
    const resposta = await fetch("capitais.json");
    const dados = await resposta.json();

    grafo.seed(dados);
    mostrarGrafoNaTela();
    preencherCapitais();
  } catch (erro) {
    document.getElementById("origem").innerHTML = "<option value=''>Capitais indisponíveis</option>";
    document.getElementById("destino").innerHTML = "<option value=''>Capitais indisponíveis</option>";
    mostrarErro(
      "Não foi possível carregar o arquivo capitais.json. Abra a página por um servidor local " +
        "(por exemplo, o Live Server do VS Code) e confira se o arquivo está na mesma pasta."
    );
  }
}

document.getElementById("formulario").addEventListener("submit", (evento) => {
  evento.preventDefault();
  buscarCaminho();
});

const botaoTopo = document.getElementById("botaoTopo");

window.addEventListener("scroll", () => {
  if (window.scrollY > 300) {
    botaoTopo.classList.add("visivel");
  } else {
    botaoTopo.classList.remove("visivel");
  }
});

botaoTopo.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

iniciar();
