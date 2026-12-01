# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Liderança das células Kids e Juvenis da Igreja Videira Barra Funda. A pastora, a discipuladora e o líder de célula usam o celular, em português, para registrar a chamada da semana e fechar o mês da própria árvore. O líder vê só a própria célula. A discipuladora e quem está acima dela vêem a subárvore, inclusive discipuladoras subordinadas.

## Product Purpose

Vide Freq Kids guarda a frequência e o fechamento das células de crianças e juvenis. A criança começa visitante. Quatro presenças seguidas de célula a tornam membro; oito faltas seguidas devolvem o membro a visitante. O status gravado só muda na virada do mês. A sequência atravessa meses. O culto não entra na conta.

## Positioning

A rede pode existir sem pastora: a discipuladora raiz é o topo. Quando uma pastora entra, ela se liga acima das discipuladoras que já existem, sem migrar células nem crianças. A semana com o outro responsável, na guarda compartilhada, não conta como presença nem como falta e não quebra a sequência.

## Operating Context

A chamada é semanal, no encontro da célula. O fechamento olha o mês anterior. As contas nascem com a liderança; não há cadastro público. O primeiro acesso cria a discipuladora raiz. Quem recebe senha temporária troca a senha antes de seguir.

## Capabilities and Constraints

- Papéis: `pastor`, `discipulador`, `lider`. Admin só cria o primeiro acesso e pode vincular uma pastora; não abre a árvore de outra discipuladora.
- Multiplicar célula e remanejar crianças fica com a discipuladora ou quem está acima, dentro da subárvore. A frequência antiga permanece na célula em que aconteceu.
- O app é mobile-first, em pt-BR, sobre Next.js e Supabase com RLS. O cliente só usa a chave publicável.
- Nomes reais de crianças e líderes não entram em exemplo, seed de desenvolvimento nem documentação.

## Brand Commitments

A marca visível é Radicais Kids. O logo oficial está em `public/brand/logo-radicais-kids.png`; o recorte do personagem, em `public/brand/logo-radicais-kids-mark.png`. A paleta e as fontes já estão no produto e não devem ser substituídas por outra identidade. O texto da interface fica em português.

## Evidence on Hand

- Logo e recorte em `public/brand/`.
- Cores, fontes e cartões em `src/app/globals.css`, `src/components/module-card.tsx` e `src/components/app-shell.tsx`.
- Rede fictícia de desenvolvimento em `supabase/seed.sql`, sem nomes reais.

## Product Principles

- Cada pessoa vê só a árvore que a hierarquia permite.
- Status de visitante e membro é uma regra datada, não um palpite da tela.
- A chamada do mês aberto não muda o status gravado.
- A interface cabe no celular e fala a língua de quem lança a frequência.
