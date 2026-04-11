# Growth Marfin — Redesign Spec

## Objetivo

Reformular a landing page https://growth.marfin.co/ com estética inspirada em campanhas Nike: tipografia Black all caps, alto contraste preto/branco, fundos alternados com off-white/bege. Projeto novo em React + Vite + Tailwind, substituindo a versão atual em WordPress/Elementor.

## Stack

- React + Vite + Tailwind CSS
- Framer Motion (animações sutis)
- Fonte: Brut Grotesque (BureauBrut) — self-hosted via @font-face

## Design Tokens

### Cores

| Token         | Valor     | Uso                          |
|---------------|-----------|------------------------------|
| `black`       | `#000000` | Fundos escuros, texto claro  |
| `white`       | `#FFFFFF` | Texto em fundos escuros      |
| `offwhite`    | `#F5F0EB` | Fundos alternados claros     |

### Tipografia

| Uso        | Peso           | Transform | Tracking       | Tamanho (desktop) |
|------------|----------------|-----------|----------------|--------------------|
| Título H1  | Black (900)    | uppercase | -0.04em        | 8-10vw             |
| Título H2  | Black (900)    | uppercase | -0.03em        | 5-6vw              |
| Subtítulo  | Bold (700)     | uppercase | -0.02em        | 2-3vw              |
| Body       | Book (400)     | none      | normal         | 1.125rem (18px)    |
| CTA        | Bold (700)     | uppercase | 0.05em         | 0.875rem (14px)    |

### Fontes a carregar

- BrutGrotesqueTEST-Black.otf (títulos)
- BrutGrotesqueTEST-Bold.otf (subtítulos, CTAs)
- BrutGrotesqueTEST-Book.otf (body)
- BrutGrotesqueTEST-Regular.otf (body fallback)

Origem dos arquivos: `/Users/Ivan/Downloads/BureauBrut-TESTVersions/BrutGrotesque/`

## Layout

- Seções full-height (~100vh), alternando fundo preto e off-white
- Grid de 12 colunas, conteúdo centrado ou split (texto + imagem)
- Padding generoso: 80-120px vertical, 5-8% horizontal
- Breakpoints: mobile (<768px), tablet (768-1024px), desktop (>1024px)

## Animações

- Framer Motion
- Fade-in-up em textos ao entrar no viewport (threshold 0.2)
- Reveal suave em imagens (scale 0.95 → 1 + opacity 0 → 1)
- Duração: 0.6-0.8s, easing: ease-out
- Sem animação de scroll pesada (parallax, etc.)

## Seções (ordem)

### 1. Hero — fundo preto

- Nav: logo Marfin (branco) à esquerda, minimal
- Título: "GROWTH AS A SERVICE PARA SUA MARCA IR ALÉM." — Brut Black, ~8vw, branco
- Subtítulo: "Uma assinatura de Growth. Uma metodologia vencedora. Feito para scale-ups." — Brut Book, branco 70% opacidade
- CTA: botão branco, texto preto, all caps bold — "QUERO VER O PREÇO" (scroll to seção preço)

### 2. Problema — fundo off-white

- Título: "VOCÊ SABE O QUE FAZER PARA SE TORNAR UMA SCALE-UP?" — Brut Black, ~5vw, preto
- Layout split: texto à esquerda, imagem placeholder à direita
- Body: frases curtas sobre complexidade de aquisição/retenção e escalar produto
- Conclusão: "E nós resolvemos isso"

### 3. Solução — fundo preto

- Título: "APRESENTAMOS O GROWTH AS A SERVICE" — branco
- Subtítulo: "É um time de Growth, mas por assinatura!" — branco
- Imagem placeholder grande centralizada, estilo editorial

### 4. Diferenciais — fundo off-white

- Grid 3 colunas (stack mobile):
  1. Estratégia Personalizada
  2. Squad Dedicado
  3. Resultados Mensuráveis
- Cada bloco: imagem placeholder pequena + título Bold uppercase + texto Book
- Conteúdo mantido da página atual

### 5. Benefícios — fundo preto

- Título: "LIBERTE-SE DO PESO DE CRIAR UMA SQUAD DE GROWTH" — branco, grande
- Lista 2 colunas: Growth full-service, Mensalidade fixa, Sem contratos, Sem dor de cabeça
- Cada item: texto Bold, grande

### 6. Preço — fundo off-white

- "R$ 15K" — Brut Black, ~12vw, preto
- "POR MÊS" — subtítulo abaixo
- Lista de vantagens inclusas (squad dedicado, estratégia, sem contratos, pause quando quiser, talentos sêniores, etc.)
- Dois CTAs: "FALE COM O EXPERT" e "AGENDE UMA CONVERSA" — botões pretos, texto branco, link WhatsApp

### 7. Processo — fundo preto

- 4 etapas em linha horizontal (stack vertical mobile)
- Números: 01, 02, 03, 04 — Brut Black, grandes
- Descrições: Consultoria → Implementação → Análise → Retenção
- Estilo minimalista

### 8. Footer — fundo preto

- Tagline: "GO BEYOND. FEARLESS." — grande, centralizado, branco
- Logo Marfin
- "Full-service Growth Subscription"
- Copyright: "Todos os direitos reservados. Marfin®"

## Imagens

- Todas placeholder por enquanto (blocos cinza com aspect ratio definido)
- Formatos esperados: hero (16:9), split (4:3), cards (1:1), editorial (3:2)

## CTAs — Destinos

- "QUERO VER O PREÇO" → scroll suave para seção Preço (#planos)
- "FALE COM O EXPERT" → WhatsApp (manter link atual)
- "AGENDE UMA CONVERSA" → WhatsApp (manter link atual)

## Responsividade

- Mobile: títulos escalam para ~10vw min 32px, seções stack vertical, grid 1 coluna
- Tablet: grid 2 colunas nos diferenciais, títulos ~7vw
- Desktop: layout completo conforme spec

## Estrutura de Arquivos

```
growth-marfin/
├── index.html
├── package.json
├── vite.config.ts
├── tailwind.config.ts
├── postcss.config.js
├── public/
│   └── fonts/
│       ├── BrutGrotesque-Black.otf
│       ├── BrutGrotesque-Bold.otf
│       ├── BrutGrotesque-Book.otf
│       └── BrutGrotesque-Regular.otf
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── index.css          (Tailwind + @font-face)
│   ├── components/
│   │   ├── Navbar.tsx
│   │   ├── Hero.tsx
│   │   ├── Problema.tsx
│   │   ├── Solucao.tsx
│   │   ├── Diferenciais.tsx
│   │   ├── Beneficios.tsx
│   │   ├── Preco.tsx
│   │   ├── Processo.tsx
│   │   ├── Footer.tsx
│   │   └── ui/
│   │       ├── Button.tsx
│   │       ├── SectionWrapper.tsx  (100vh + bg color + padding)
│   │       ├── FadeIn.tsx          (Framer Motion wrapper)
│   │       └── Placeholder.tsx     (imagem placeholder)
│   └── lib/
│       └── constants.ts    (textos, links WhatsApp, etc.)
```

## Fora de Escopo

- Deploy/hosting (será tratado separadamente)
- Imagens finais (apenas placeholders)
- Analytics/tracking
- SEO avançado (meta tags básicas apenas)
- Domínio/DNS
