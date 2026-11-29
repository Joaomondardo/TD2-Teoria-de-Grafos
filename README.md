# Caminho Mais Barato entre Capitais

Trabalho de Desenvolvimento 02 (TD 02) da disciplina de **Teoria de Grafos**, curso de Ciência da Computação da UNESC.

O programa responde a uma pergunta simples:

> "Quero viajar de carro de uma capital brasileira até outra. Qual é o caminho que **gasta menos dinheiro**, somando combustível e pedágios?"

---

## Índice

1. [Como rodar o projeto](#1-como-rodar-o-projeto)
2. [A ideia por trás do projeto, sem termos técnicos](#2-a-ideia-por-trás-do-projeto-sem-termos-técnicos)
3. [Os arquivos do projeto](#3-os-arquivos-do-projeto)
4. [Os dados: o arquivo capitais.json](#4-os-dados-o-arquivo-capitaisjson)
5. [O que é um grafo](#5-o-que-é-um-grafo)
6. [Como o programa guarda o grafo](#6-como-o-programa-guarda-o-grafo)
7. [Seed: colocando os dados no grafo](#7-seed-colocando-os-dados-no-grafo)
8. [Show: mostrando o grafo](#8-show-mostrando-o-grafo)
9. [Como o custo da viagem é calculado](#9-como-o-custo-da-viagem-é-calculado)
10. [Algoritmo de Dijkstra com Heap](#10-algoritmo-de-dijkstra-com-heap)
11. [Algoritmo de Bellman-Ford](#11-algoritmo-de-bellman-ford)
12. [Comparando os dois: o tempo de execução](#12-comparando-os-dois-o-tempo-de-execução)
13. [Rota inexistente e outros avisos](#13-rota-inexistente-e-outros-avisos)
14. [A interface, tela por tela](#14-a-interface-tela-por-tela)
15. [Pegadinhas dos dados](#15-pegadinhas-dos-dados)
16. [Exemplos para testar](#16-exemplos-para-testar)
17. [Glossário](#17-glossário)

---

## 1. Como rodar o projeto

O programa precisa ler o arquivo `capitais.json`. Por segurança, os navegadores **não deixam** uma página lida direto do computador (clicando duas vezes no `index.html`) abrir outros arquivos. Por isso é preciso abrir por um servidor local, que é bem fácil:

**Opção 1 (mais fácil): Live Server no VS Code**
1. Instale a extensão **Live Server** no VS Code.
2. Abra a pasta do projeto.
3. Clique com o botão direito em `index.html` e escolha **Open with Live Server**.

**Opção 2: pelo terminal** (precisa do Node.js instalado)
```
npx serve
```
Depois abra o endereço que aparecer no terminal.

Não é preciso instalar nada além disso. O projeto usa apenas HTML, CSS e JavaScript puro, sem bibliotecas.

---

## 2. A ideia por trás do projeto, sem termos técnicos

Imagine um mapa do Brasil com as capitais e as estradas que ligam algumas delas. Nem toda capital tem estrada direta para todas as outras. De Porto Alegre, por exemplo, só dá para ir direto a Florianópolis. Para chegar a Manaus, você passa por várias capitais no meio do caminho.

Cada vez que você **chega** a uma capital, paga um **pedágio**. E a cada quilômetro rodado, gasta **combustível**.

Entre Porto Alegre e Manaus existem vários caminhos possíveis. O programa testa as possibilidades de forma inteligente e mostra qual delas custa menos no total.

Atenção: o caminho mais barato **nem sempre é o mais curto**. Um caminho um pouco mais longo, mas com menos pedágios, pode sair mais em conta. Por isso o programa calcula o dinheiro gasto e não apenas os quilômetros.

---

## 3. Os arquivos do projeto

| Arquivo | Para que serve |
|---|---|
| `index.html` | A estrutura da página: campos, botão, áreas de resultado. É o "esqueleto". |
| `style.css` | A aparência: cores, tamanhos, espaçamentos. É a "pintura". |
| `app.js` | O "cérebro": monta o grafo, calcula o caminho mais barato e preenche a tela. |
| `capitais.json` | Os dados: as 27 capitais, o pedágio de cada uma e as distâncias até as vizinhas. |
| `README.md` | Este arquivo de explicação. |

---

## 4. Os dados: o arquivo capitais.json

O professor forneceu este arquivo. Cada capital aparece assim:

```json
{
  "Manaus": {
    "toll": 50,
    "neighbors": {
      "Boa Vista": 785,
      "Porto Velho": 901
    }
  }
}
```

Como ler:
- `"Manaus"` é o nome da capital.
- `"toll"` (pedágio, em inglês) é o valor cobrado em reais quando você chega nessa capital. Aqui, R$ 50.
- `"neighbors"` (vizinhas) lista as capitais ligadas por estrada direta e a distância em km. De Manaus a Boa Vista são 785 km.

No total, o arquivo tem **27 capitais** e **50 estradas** entre elas.

---

## 5. O que é um grafo

**Grafo** é a forma que a matemática e a computação usam para representar "coisas ligadas entre si". Ele tem só duas peças:

| Peça | Nome técnico | No nosso projeto |
|---|---|---|
| Os pontos | **Vértices** | As capitais |
| As ligações entre os pontos | **Arestas** | As estradas entre capitais |

Cada aresta tem um número associado (um "peso"). No nosso caso, os quilômetros.

**Grafo não direcionado:** significa que a estrada vale nos dois sentidos. Se dá para ir de Manaus a Boa Vista, dá para ir de Boa Vista a Manaus, com os mesmos 785 km.

```
 Porto Alegre ── 476 km ── Florianópolis ── 300 km ── Curitiba ── 408 km ── São Paulo
```

---

## 6. Como o programa guarda o grafo

O professor pediu uma **Lista de Adjacências**. É como uma agenda: para cada capital, o programa guarda a lista das suas vizinhas.

```
Manaus      → Boa Vista (785 km), Porto Velho (901 km), Rio Branco (1445 km), ...
Boa Vista   → Manaus (785 km), Belém (6083 km)
Macapá      → (ninguém)
```

No código, isso está na classe `Grafo` do `app.js`. Dentro dela há um `Map` (uma espécie de dicionário) chamado `vertices`. Para cada capital ele guarda:
- o **pedágio** daquela capital;
- um segundo `Map` com as **vizinhas** e as distâncias.

Quando uma estrada é cadastrada, a função `adicionarAresta` escreve a ligação **nos dois sentidos**: coloca Boa Vista na lista de Manaus e Manaus na lista de Boa Vista. É isso que torna o grafo não direcionado.

---

## 7. Seed: colocando os dados no grafo

**Seed** significa "semente" ou "plantar". É a função `seed` que lê o conteúdo do `capitais.json` e o coloca dentro do grafo.

Ela trabalha em **duas etapas**, e há um motivo importante:

1. **Primeira etapa:** cadastra todas as capitais, cada uma com seu pedágio.
2. **Segunda etapa:** cadastra as estradas entre elas.

Por que não fazer tudo de uma vez? No arquivo, Manaus aparece antes de Cuiabá. Se o programa tentasse ligar Manaus a Cuiabá logo ao ler Manaus, Cuiabá ainda não existiria no grafo e a estrada se perderia. Cadastrando todas as capitais primeiro, isso nunca acontece.

---

## 8. Show: mostrando o grafo

**Show** significa "mostrar". É a função `show` que exibe cada capital e suas vizinhas.

- Ela escreve o grafo no **console do navegador**. Para ver, aperte `F12` e abra a aba "Console".
- Na página, o bloco **"Grafo das capitais"** mostra a mesma informação em cards: um por capital, com o pedágio e as vizinhas em etiquetas (por exemplo, "Boa Vista · 785 km").

Esse bloco vem recolhido. Clique no título para abrir.

---

## 9. Como o custo da viagem é calculado

Cada trecho da viagem (de uma capital até a próxima) custa:

```
custo do trecho = (km ÷ autonomia) × preço do litro  +  pedágio da capital onde você chega
```

Passo a passo, com um exemplo: Porto Alegre → Florianópolis, 476 km, gasolina a R$ 6,00 o litro, carro que faz 10 km por litro.

1. **Litros gastos:** 476 ÷ 10 = 47,6 litros.
2. **Dinheiro em combustível:** 47,6 × R$ 6,00 = **R$ 285,60**.
3. **Pedágio** de Florianópolis: **R$ 20,00**.
4. **Custo do trecho:** R$ 285,60 + R$ 20,00 = **R$ 305,60**.

O custo da viagem inteira é a soma dos custos de todos os trechos.

### Regra do pedágio

O enunciado diz: *"Considerar o valor cobrado de pedágio quando se passar por uma capital"*. Interpretamos assim:

- O pedágio é cobrado **toda vez que você chega a uma capital**, seja uma capital do meio do caminho ou o destino final.
- A **capital de origem não paga**, porque você já está lá no início.

Na tela, isso aparece como "Partida" (sem pedágio) na primeira capital e "Pedágio R$ …" nas seguintes. A última mostra "Destino · Pedágio R$ …".

---

## 10. Algoritmo de Dijkstra com Heap

Um **algoritmo** é uma receita passo a passo. O de **Dijkstra** (lê-se "dáicstra") encontra o caminho de menor custo entre dois pontos de um grafo.

### A ideia, em linguagem comum

Pense em alguém explorando o mapa a partir da origem, sempre seguindo o caminho **mais barato ainda não explorado**:

1. Anote que chegar à origem custa **R$ 0**. Para todas as outras capitais, anote "custo desconhecido" (infinito).
2. Entre as capitais ainda não visitadas, escolha a que tem o **menor custo anotado**. Chame-a de "atual".
3. Olhe as vizinhas da atual. Para cada uma, calcule: *custo para chegar na atual + custo do trecho*.
4. Se esse valor for **menor** do que o que estava anotado para a vizinha, atualize a anotação e lembre de qual capital você veio.
5. Marque a atual como visitada e volte ao passo 2.
6. Pare quando a capital escolhida for o **destino**. O custo dele já é o menor possível.

Isso funciona porque nenhum custo é negativo: ninguém recebe dinheiro para viajar. Então, quando uma capital é escolhida como a mais barata, não existe um caminho escondido mais barato até ela.

### O que é o Heap

No passo 2, é preciso achar "a capital com o menor custo" várias vezes. Procurar na lista inteira toda vez seria lento. O **Heap** (aqui, um *Min-Heap*) resolve isso.

Imagine uma fila em que **sempre o mais barato fica na frente**. Quando alguém novo entra, ele se encaixa na posição certa. Quando você pede o próximo, o mais barato sai sem esforço. Por dentro, o Heap é uma árvore organizada para que o menor valor fique sempre no topo.

No código está a classe `MinHeap`, escrita à mão (sem biblioteca), com três operações:
- `adicionar`: coloca um item e o "sobe" até a posição certa;
- `remover`: tira o menor item e reorganiza o resto;
- `estaVazio`: diz se acabaram os itens.

### Como o caminho é montado no final

Durante a busca, para cada capital o programa anota **de qual capital veio** (`anterior`). No final, parte do destino e vai voltando: Manaus veio de Cuiabá, que veio de Campo Grande, e assim até a origem. Depois inverte a lista e tem a rota na ordem certa. Isso é feito pela função `montarCaminho`.

---

## 11. Algoritmo de Bellman-Ford

O professor também pediu o algoritmo de **Bellman-Ford**, para comparar com o Dijkstra. Ele chega ao mesmo resultado, mas por outro método, mais "força bruta".

### A ideia

1. Anote custo **R$ 0** na origem e **infinito** nas demais.
2. Repita (número de capitais − 1) vezes, ou seja, **26 rodadas**:
   - Passe por **todas as estradas** do mapa.
   - Para cada uma, veja se chegar por ali é mais barato do que o custo já anotado. Se for, atualize.
3. No final, os custos anotados são os menores possíveis.

Ele não escolhe "a mais barata primeiro". Ele simplesmente revisa todas as estradas muitas vezes até garantir que nada mais melhora. Por isso é mais lento, mas é muito simples e também funciona com custos negativos (o que não é o nosso caso).

---

## 12. Comparando os dois: o tempo de execução

| | Dijkstra com Heap | Bellman-Ford |
|---|---|---|
| Como pensa | Explora sempre o mais barato primeiro | Revisa todas as estradas várias vezes |
| Quando para | Ao chegar no destino | Só depois de todas as rodadas |
| Velocidade | Mais rápido | Mais lento |
| Custos negativos | Não aceita | Aceita |

A tela mostra o **tempo de cada um** em milissegundos, com uma barra proporcional e uma frase como "Dijkstra foi 5.3× mais rápido".

### Por que 1000 execuções?

Com só 27 capitais, cada algoritmo termina em menos de um centésimo de milésimo de segundo. O relógio do navegador não tem precisão para medir algo tão rápido numa execução só (ele mostraria 0). Então o programa **executa cada algoritmo 1000 vezes e mostra a média**. É como medir 1000 voltas numa pista e dividir por 1000, em vez de tentar cronometrar uma volta de um instante.

Os tempos mudam um pouco a cada clique (o computador está fazendo outras coisas ao mesmo tempo), mas a diferença entre os algoritmos se mantém.

### Conferindo se estão certos

Os dois algoritmos devem sempre chegar ao **mesmo custo**. Os dois cards de tempo mostram o custo que cada um encontrou, e eles são iguais. Isso foi testado em todos os pares possíveis de capitais, e também contra uma busca que testa todos os caminhos possíveis, sem nenhuma divergência.

---

## 13. Rota inexistente e outros avisos

**Rota inexistente:** **Macapá** está no arquivo, mas **não tem nenhuma estrada** ligando-a às outras capitais (na vida real, também não há estrada ligando Macapá ao resto do Brasil). Se você escolher Macapá como origem ou destino, os algoritmos não encontram caminho e a tela mostra:

> Rota inexistente: não existe caminho entre Macapá e São Paulo.

Internamente, quando o custo do destino continua "infinito" no final, significa que ele nunca foi alcançado.

**Outros avisos:**
- **Origem igual ao destino:** pede para escolher capitais diferentes.
- **Preço ou autonomia zerados, negativos ou em branco:** pede valores maiores que zero.
- **Arquivo não carregou:** avisa para abrir pelo Live Server.

---

## 14. A interface, tela por tela

### Dados da viagem
- **Capital de Origem** e **Capital de Destino:** listas com as 27 capitais, carregadas do arquivo.
- **Preço do combustível:** valor do litro em reais.
- **Autonomia:** quantos quilômetros o carro faz com um litro.
- **Buscar Caminho Mais Barato:** executa a busca. Ao terminar, a página rola até o resultado.

A tela já abre com um exemplo preenchido (Porto Alegre → Manaus, R$ 6,00 por litro, 10 km/L).

### Caminho de Menor Custo
- A **sequência de capitais** da rota, com os km de cada trecho e o custo de combustível e pedágio de cada um. No celular, vira uma lista vertical.
- O **valor total da viagem**, em destaque.
- O detalhamento: **combustível**, **pedágios** e **distância total**.

### Tempo médio de execução
- Os tempos do Dijkstra e do Bellman-Ford, com barras e a comparação.

### Grafo das capitais
- Bloco recolhível com o grafo completo (a função Show), em cards.

### Extras
- Botão **↑** no canto, que aparece ao rolar a página e leva de volta ao topo.
- Layout que se adapta a telas grandes e a celulares.

---

## 15. Pegadinhas dos dados

Ao analisar o arquivo, apareceram detalhes que podem enganar:

1. **Os pedágios importam de verdade.** Existem 4 casos em que ir direto entre duas capitais tem **exatamente a mesma distância** de passar por uma terceira:

   | Direto | Passando por outra capital |
   |---|---|
   | Manaus → Rio Branco: 1445 km | Manaus → Porto Velho → Rio Branco: 901 + 544 = 1445 km |
   | Cuiabá → Manaus: 2357 km | Cuiabá → Porto Velho → Manaus: 1456 + 901 = 2357 km |
   | Belém → Manaus: 5298 km | Belém → Cuiabá → Manaus: 2941 + 2357 = 5298 km |
   | Belém → Boa Vista: 6083 km | Belém → Manaus → Boa Vista: 5298 + 785 = 6083 km |

   Quem olhasse só os quilômetros ficaria empatado. O pedágio da capital do meio desempata: a rota direta sai mais barata porque evita pagar mais um pedágio.

2. **Macapá não tem vizinhas.** Serve para testar a mensagem de rota inexistente.
3. **Nomes escritos de forma diferente da oficial.** O arquivo escreve "São Luis" (sem acento) e "Aracajú" (com acento no final). Eles precisam ficar **exatamente assim** em todo o arquivo, senão as ligações se perdem.
4. **O custo depende do sentido.** Ir de A para B cobra o pedágio de B; ir de B para A cobra o pedágio de A. A distância é a mesma, mas o custo da viagem pode ser diferente na ida e na volta. Por isso o custo é calculado a cada trecho em vez de ser guardado na estrada.
5. **A ordem de cadastro importa**, por isso o Seed funciona em duas etapas (veja a seção 7).

---

## 16. Exemplos para testar

Todos com gasolina a **R$ 6,00** e autonomia de **10 km/L**.

| Origem → Destino | Resultado esperado |
|---|---|
| Manaus → Rio Branco | Rota direta, 1.445 km, **R$ 887,00** (R$ 867,00 de combustível + R$ 20,00 de pedágio) |
| Porto Alegre → Manaus | Porto Alegre → Florianópolis → Curitiba → Campo Grande → Cuiabá → Manaus, 4.818 km, **R$ 3.100,80** (R$ 2.890,80 de combustível + R$ 210,00 de pedágios) |
| Macapá → qualquer capital | **Rota inexistente** |
| Qualquer capital → ela mesma | Aviso para escolher capitais diferentes |

Experimente também mudar o preço do combustível ou a autonomia e observar como o custo total muda. Em alguns casos, o caminho escolhido muda, porque o peso do combustível em relação aos pedágios muda.

---

## 17. Glossário

| Termo | Significado simples |
|---|---|
| **Grafo** | Conjunto de pontos ligados entre si por linhas. |
| **Vértice** | Cada ponto do grafo (aqui, uma capital). |
| **Aresta** | Cada ligação entre dois pontos (aqui, uma estrada). |
| **Não direcionado** | A ligação vale nos dois sentidos. |
| **Lista de adjacências** | Forma de guardar o grafo: para cada ponto, a lista dos vizinhos. |
| **Vizinhos / adjacentes** | Pontos ligados diretamente a um ponto. |
| **Peso** | Número associado a uma ligação (aqui, os quilômetros). |
| **Seed** | Função que carrega os dados do arquivo para dentro do grafo. |
| **Show** | Função que mostra o grafo. |
| **Algoritmo** | Receita passo a passo para resolver um problema. |
| **Dijkstra** | Algoritmo que acha o caminho de menor custo explorando sempre o mais barato primeiro. |
| **Bellman-Ford** | Algoritmo que acha o caminho de menor custo revisando todas as ligações várias vezes. |
| **Heap** | Estrutura que mantém o menor valor sempre à frente, para pegá-lo rapidamente. |
| **Autonomia** | Quantos quilômetros o carro anda com um litro. |
| **Pedágio** | Valor cobrado ao chegar numa capital. |
| **Live Server** | Extensão do VS Code que abre a página por um servidor local. |
| **JSON** | Formato de arquivo de texto usado para guardar dados organizados. |
