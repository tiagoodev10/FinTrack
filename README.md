# <img src="FinTrack/frontend/src/assets/Fintrack(1).jpg" alt="FinTrack Logo" width="200">


# 🟢 FINTRACK

### Encontre o que procura. Compare preços. Economize mais.

O **FinTrack** é uma plataforma de busca e comparação de preços desenvolvida para facilitar a procura por produtos e ajudar consumidores a encontrar as melhores ofertas disponíveis em diferentes lojas.

A proposta é centralizar informações de produtos, estabelecimentos e preços em um único ambiente, tornando a experiência de pesquisa mais simples, rápida e eficiente.

---

## 🎯 Objetivo do projeto

O principal objetivo do FinTrack é reduzir o tempo gasto na procura por produtos e oferecer uma maneira prática de comparar preços entre diferentes estabelecimentos.

A plataforma busca proporcionar:

- 🔎 **Busca inteligente:** encontre produtos de maneira simples e intuitiva.
- 💰 **Comparação de preços:** visualize diferentes ofertas para um mesmo produto.
- 🏪 **Múltiplas lojas:** consulte ofertas disponibilizadas por diferentes estabelecimentos.
- 📊 **Histórico de preços:** acompanhe a evolução dos valores dos produtos.
- ❤️ **Favoritos:** mantenha seus produtos de interesse organizados.
- 📱 **Experiência responsiva:** interface adaptável a diferentes dispositivos.

---

## ⚙️ Tecnologias utilizadas

O FinTrack utiliza tecnologias modernas para construir uma aplicação organizada, escalável e de fácil manutenção.

### Front-end
- Angular
- HTML5
- CSS3
- TypeScript

### Back-end
- Node.js
- Express.js
- JavaScript

### Banco de dados
- MySQL
- Sequelize ORM

### Segurança e autenticação
- JSON Web Token (JWT)
- Refresh Token

---

## 🏗️ Estrutura do projeto

O projeto segue uma organização que separa as responsabilidades entre interface, processamento de dados e persistência.

| Camada | Responsabilidade |
|---|---|
| Front-end | Interface e interação com o usuário |
| Back-end | Regras de negócio e gerenciamento das requisições |
| Banco de dados | Armazenamento e relacionamento das informações |
| Serviços externos | Coleta e consulta de informações sobre produtos e ofertas |

---

## Execução local

1. Configure `FinTrack/backend/.env` com os dados do MySQL e `SERP_API_KEY` (use `.env.example` como referência).
   Para login Google, configure `OAUTH_CLIENT_ID`, `OAUTH_CLIENT_SECRET` e `GOOGLE_REDIRECT_URI`.
   Cadastre no Google Cloud o URI exato `http://localhost:3000/api/auth/google/callback` como redirect autorizado;
   `FRONTEND_URL` deve apontar para a origem onde o Angular está sendo servido.
2. Inicie a API com `npm --prefix FinTrack/backend run dev`.
3. Inicie o front com `npm --prefix FinTrack/frontend start -- --host localhost --port 4200`.
4. Acesse `http://localhost:4200`. O proxy do Angular encaminha `/api` para a API na porta 3000.

Se o Google Custom Search falhar ou não tiver credenciais, a busca web usa o mecanismo `google` da SerpAPI como fallback.

---

## 🗄️ Modelagem de dados

A estrutura do banco de dados foi planejada para manter produtos independentes de lojas e ofertas, permitindo que um mesmo produto possua diferentes preços em diferentes estabelecimentos.

Principais entidades:

- **Users:** gerenciamento dos usuários.
- **Products:** cadastro e identificação dos produtos.
- **Stores:** estabelecimentos que disponibilizam ofertas.
- **Product Offers:** relacionamento entre produtos e lojas, contendo informações sobre preços e disponibilidade.
- **Price History:** histórico de alterações nos preços.
- **Categories:** organização dos produtos por categorias.
- **Searches:** registro das pesquisas realizadas.
- **Favorites:** produtos salvos pelos usuários.

---

## 🔍 Proposta de funcionamento

O funcionamento central do FinTrack é baseado em uma experiência de pesquisa simplificada:

1. O usuário pesquisa pelo produto desejado.
2. A plataforma consulta as fontes de informações disponíveis.
3. Os resultados são organizados de acordo com os produtos encontrados.
4. As ofertas são apresentadas para facilitar a comparação.
5. O usuário pode identificar onde encontrar o produto pelo melhor preço.

---

## 🚀 Desenvolvimento

O FinTrack é um projeto em desenvolvimento, com foco na construção de uma plataforma funcional, escalável e preparada para receber novas funcionalidades.

A arquitetura busca facilitar futuras implementações, integrações com serviços externos e expansão das funcionalidades da aplicação.

---

## 👨‍💻 Autor

**Tiago Rodrigues Pantrigo**

Desenvolvedor em formação, interessado em desenvolvimento Back-end, arquitetura de software e construção de soluções tecnológicas.

- GitHub: [@tiagoodev10](https://github.com/tiagoodev10)

---

<p align="center">
  Desenvolvido com 💚 por Tiago Rodrigues Pantrigo
</p>
