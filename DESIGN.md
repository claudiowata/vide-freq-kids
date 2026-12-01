---
name: Vide Freq Kids
description: Frequência das células Radicais Kids no celular da liderança.
colors:
  primary: "#682a86"
  primary-deep: "#541f70"
  ink: "#3e145c"
  sun: "#ffc50f"
  sky: "#0098b5"
  pink: "#c31a77"
  background: "#fff8ee"
  card: "#ffffff"
  notice: "#f4ecfb"
  muted: "#f6efe4"
  muted-foreground: "#5c4578"
  border: "#eadff2"
  input: "#e6d5ef"
  sun-wash: "#ffe38a"
  pink-wash: "#f8d7ea"
typography:
  display:
    fontFamily: "Fraunces, ui-serif, serif"
    fontSize: "2.25rem"
    fontWeight: 400
    lineHeight: 1.1
  headline:
    fontFamily: "Fraunces, ui-serif, serif"
    fontSize: "1.5rem"
    fontWeight: 400
    lineHeight: 1.2
  body:
    fontFamily: "\"Source Sans 3\", ui-sans-serif, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "\"Source Sans 3\", ui-sans-serif, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.14em"
rounded:
  sm: "0.75rem"
  md: "1rem"
  lg: "1.5rem"
  full: "9999px"
spacing:
  sm: "0.5rem"
  md: "0.75rem"
  lg: "1.5rem"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.card}"
    rounded: "{rounded.full}"
    height: "2.75rem"
    padding: "0 1.25rem"
    typography: "{typography.label}"
  button-primary-hover:
    backgroundColor: "{colors.primary-deep}"
    textColor: "{colors.card}"
    rounded: "{rounded.full}"
  button-outline:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    height: "2.75rem"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "1.5rem"
  input:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "2.75rem"
    padding: "0.5rem 0.75rem"
---

# Design System: Vide Freq Kids

## Overview

**Creative North Star: "A ficha da célula no colo"**

A tela é o caderno da liderança Radicais Kids, aberto no celular antes e depois do encontro. O fundo creme, o roxo da marca e o logo do personagem já estão decididos. Fraunces carrega o cumprimento e o título do cartão. Source Sans 3 carrega a chamada, o fechamento e os nomes.

A densidade é de formulário, não de vitrine. Um cartão branco por tarefa, uma ação principal em pílula roxa, e o amarelo, o teal e o rosa só como acento herdado do logo. Não há segunda paleta.

**Key Characteristics:**

- Mobile-first, com a navegação embaixo e o conteúdo numa coluna.
- Roxo `#682a86` para ação, título curto e foco.
- Creme `#fff8ee` no fundo da página e no miolo das listas.
- Cartão branco de canto largo, com um anel roxo bem claro.
- Texto em português, sem trocar a marca por uma identidade genérica.

## Colors

A paleta é a amostra do logo Radicais Kids já usada em `src/app/globals.css` e no README. Nenhum tom novo entra no lugar destes.

### Primary

- **Roxo Radicais** (`#682a86`): botão principal, sobrancelha do cartão, anel de foco e `theme-color`.
- **Roxo pressionado** (`#541f70`): hover do botão principal.

### Secondary

- **Amarelo do logo** (`#ffc50f`): acento do logo e o brilho `#ffe38a` no topo do fundo. Não é cor de botão nem de texto pequeno.

### Tertiary

- **Teal do logo** (`#0098b5`): acento do logo. Não substitui o roxo da interface.
- **Rosa do logo** (`#c31a77`): acento do logo e o brilho `#f8d7ea` no fundo.

### Neutral

- **Tinta** (`#3e145c`): texto.
- **Fundo creme** (`#fff8ee`): página e bloco de lista.
- **Cartão** (`#ffffff`): superfície principal.
- **Aviso** (`#f4ecfb`): faixa roxa clara de confirmação.
- **Mudo** (`#f6efe4`) e **texto mudo** (`#5c4578`): apoio.
- **Borda** (`#eadff2`) e **campo** (`#e6d5ef`): divisões e inputs.

**The One Voice Rule.** O roxo faz a ação. Amarelo, teal e rosa não ganham botão, link ou título próprio.

## Typography

**Display Font:** Fraunces (com `ui-serif`)
**Body Font:** Source Sans 3 (com `ui-sans-serif`)

**Character:** Fraunces é o cumprimento e o título. Source Sans 3 é a leitura e o controle. As duas já vêm de `next/font` em `src/app/layout.tsx`.

### Hierarchy

- **Display** (regular, `text-4xl`, tight): o "Olá" do shell.
- **Headline** (regular, `text-3xl` na entrada e `text-2xl` no cartão): título da tarefa.
- **Body** (regular, `15px` / `leading-6` no cartão, `text-sm` no apoio): explicação e lista.
- **Label** (semibold, `text-xs`, tracking `0.14em`, caixa alta): a sobrancelha do cartão, na cor primária.

## Layout

A página autenticada fica em `max-w-5xl`, com `px-4`, `pt-5` e `pb-28` para a barra de baixo. Login, setup e troca de senha ficam em `max-w-md`. O ritmo entre cartões é `gap-4`. Dentro do cartão, `space-y-3`.

## Elevation & Depth

A profundidade é um cartão branco sobre o creme, com anel e uma sombra roxa curta. Não há empilhamento de cartão dentro de cartão.

### Shadow Vocabulary

- **Cartão** (`box-shadow: 0 12px 40px rgba(92, 46, 145, 0.08)`): module card.
- **Entrada** (`box-shadow: 0 16px 50px rgba(92, 46, 145, 0.10)`): login e setup.

## Shapes

Botões são pílula. Inputs e avisos usam `rounded-xl`. Cartões e a entrada usam `rounded-3xl`. A lista interna usa `rounded-2xl`.

## Components

- **Botão principal:** pílula roxa, texto branco, altura `h-11`. O contorno é branco com anel roxo e hover `#f4ecfb`.
- **Cartão:** sobrancelha, título Fraunces e corpo Source Sans. Um cartão, uma tarefa.
- **Campo:** altura `h-11`, fundo branco, borda `#e6d5ef`, foco com anel roxo.
- **Logo:** wordmark nas telas de entrada; só o personagem no cabeçalho do app.

## Do's and Don'ts

- Use o logo e as cores já amostradas. Não invente outra paleta.
- Mantenha o texto em português e os alvos de toque perto de 44px.
- Deixe amarelo, teal e rosa no logo e no brilho do fundo.
- Não troque Fraunces nem Source Sans 3 por outra família.
- Não coloque texto pequeno sobre o amarelo.
