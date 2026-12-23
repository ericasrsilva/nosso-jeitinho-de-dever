# Nosso jeitinho de dever

Aplicativo web para controlar dívidas entre duas pessoas: lançamentos únicos ou parcelados, pagamentos, compensação automática por mês e saldo acumulado geral.

## Como usar

Abra `index.html` no navegador. Não há instalação nem etapa de build.

Para usar pelo celular, publique com o GitHub Pages: **Settings > Pages > Deploy from a branch > main / (root)**. Depois, no celular, escolha "Adicionar à Tela de Início".

## Onde ficam os dados

Nesta versão, os dados ficam só no navegador de cada aparelho. **Não há sincronização entre as duas pessoas.** Limpar os dados do navegador apaga as contas, então use Ajustes > Fazer backup.

Não envie arquivos de backup ou CSV para o repositório: eles contêm as suas contas.

## Arquivos

- `index.html`: telas e interações
- `calculo.js`: regras financeiras, em centavos inteiros
- `armazenamento.js`: gravação no navegador
- `testes/calculo.test.js`: testes das regras

## Testes

```
node testes/calculo.test.js
```
