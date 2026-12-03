<div align="center">

<img src="logo.svg" alt="MAJESTOSO" width="140">

# MAJESTOSO · Central da aliança no Dino Storm

**Site da aliança MAJESTOSO: três clãs, uma dinastia.**
Ranking de batalha, liderança, avisos, calendário, custo de **up** e controle da fama de cada clã num só lugar,
com login por conta, permissões por cargo, atualização em tempo real e **app instalável com notificações no celular**.

![HTML](https://img.shields.io/badge/HTML%20%2B%20CSS%20%2B%20JS-puro-E34F26?logo=html5&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Auth%20%2B%20Postgres%20%2B%20Realtime-3ECF8E?logo=supabase&logoColor=white)
![GitHub Pages](https://img.shields.io/badge/Hospedagem-GitHub%20Pages-222222?logo=github&logoColor=white)
![PWA](https://img.shields.io/badge/App-instal%C3%A1vel%20(PWA)-d4a640)
![Push](https://img.shields.io/badge/Notifica%C3%A7%C3%B5es-push-b8432f)
![LGPD](https://img.shields.io/badge/LGPD-privacidade-2f6fb8)

</div>

> As imagens abaixo foram geradas com **dados fictícios** de demonstração (clãs, nicks e pontuações inventados).
> O site real é de uso **privado** da aliança: só entra quem tem conta criada pela liderança.
>
> 🔗 **Site:** https://g-espindula97.github.io/majestoso/ (acesso só com conta)

---

## Visão geral

<p align="center"><img src="docs/telas/01-inicio.jpg" alt="Início" width="860"></p>

| Para os membros | Para a liderança (admin e staff) |
|---|---|
| **Início** com o clã, totais de ataque, defesa e conflito e o top méritos dos 3 clãs | **Membros & pontos**: edição rápida de level, cargo, **gabinete** (rua, distrito, cidade) e pontuação |
| **Ranking** por total, ataque, defesa ou conflito, por clã ou **geral da aliança** | **Pedidos** de troca de nick com aprovação em um clique |
| **Liderança**: quem comanda cada clã, com poder e level | **Contas de acesso** (só o admin master): criar contas, gerar senha e **link de convite** |
| **Avisos** de guerra, evento e cyber, com sininho de não lidos | **Clãs & estoque**: cor, tag, estoque de fama e % de ajuda de cada clã |
| **Calendário** de eventos da aliança ou de um clã | **Cargos**: catálogo de cargos e a fama necessária para cada promoção |
| **Fama**: quanto cada um tem e quanto falta para o próximo cargo | **Envios de fama** do estoque para os membros, com histórico |
| **Minha conta**: senha e pedido de troca de nick | **Modo guerra**: faixa de alerta para todos, ligada pelo admin |
| **Up**: custo de cada nível (20 ao 55) em dólares e materiais, e **planejar subida** de um nível a outro | **Backup**: exportar e importar todos os dados |
| **App no celular** (Android e iPhone) com **notificações** de guerra, avisos e eventos | **Notificação automática**: publicar aviso, ligar a guerra ou criar evento avisa os celulares |
| **Privacidade (LGPD)**: política, termos, baixar os próprios dados e excluir a conta | Tudo **atualiza sozinho** para todos quando a liderança salva algo |

**Cargos no site:** *Admin master* (tudo, inclusive contas de acesso) · *Admin* (vê e edita tudo) · *Staff* e *Membro* (veem só o próprio clã).

---

## Telas

### Clãs & Ranking
<p align="center"><img src="docs/telas/02-clas-ranking.jpg" alt="Clãs e ranking" width="860"></p>

### Liderança
<p align="center"><img src="docs/telas/03-lideranca.jpg" alt="Liderança" width="860"></p>

### Fama e promoções
<p align="center"><img src="docs/telas/04-fama.jpg" alt="Fama" width="860"></p>

### Avisos
<p align="center"><img src="docs/telas/05-avisos.jpg" alt="Avisos" width="860"></p>

### Calendário
<p align="center"><img src="docs/telas/06-calendario.jpg" alt="Calendário" width="860"></p>

### Up: custo por nível
Quanto custa subir cada nível do 20 ao 55: dólares e materiais de **Dino, Arma, Implante e Tecnologia**,
com gráfico de toque, setas do teclado e busca de material.
<p align="center"><img src="docs/telas/14-up.jpg" alt="Up: custo por nível" width="860"></p>

### Up: planejar subida
Escolhe a faixa (ex.: do 30 ao 40) e vê o total, quanto vai em cada tipo e a lista de materiais para farmar,
pronta para copiar e mandar no grupo.
<p align="center"><img src="docs/telas/15-up-planejar.jpg" alt="Up: planejar subida" width="860"></p>
<p align="center"><img src="docs/telas/16-up-celular.jpg" alt="Up no celular" width="860"></p>

### Minha conta
<p align="center"><img src="docs/telas/07-minha-conta.jpg" alt="Minha conta" width="860"></p>

### No celular
<p align="center"><img src="docs/telas/13-celular.jpg" alt="Versão para celular" width="860"></p>

### App e notificações
O site vira **app na tela inicial**: no Android pelo botão **Instalar** em *Minha conta*; no iPhone por
*Compartilhar › Adicionar à Tela de Início*. Com as notificações ligadas, **guerra, avisos e eventos chegam no celular**
mesmo com o app fechado. O membro escolhe em *Minha conta* se quer receber e pode desligar quando quiser.
<p align="center"><img src="docs/telas/17-app-notificacoes.jpg" alt="App e notificações" width="860"></p>

### Privacidade (LGPD)
- **Política de privacidade** e **termos de uso** no rodapé, com aceite registrado no primeiro acesso.
- Em *Minha conta*: **baixar os próprios dados** (arquivo JSON) e **excluir a conta** de vez.
- Só se guarda o necessário para o jogo: nick, clã, cargo, pontos e o endereço de notificação do aparelho (se ativado).

---

## Área do admin

### Membros & pontos
<p align="center"><img src="docs/telas/08-admin-membros.jpg" alt="Admin: membros e pontos" width="860"></p>

### Contas de acesso
Cada membro tem uma conta com o próprio nick. O admin master gera a senha ou manda um **link de convite**
(vale uma vez e expira em 7 dias) para o membro criar a própria senha.
<p align="center"><img src="docs/telas/09-admin-contas.jpg" alt="Admin: contas de acesso" width="860"></p>

### Clãs & estoque de fama
<p align="center"><img src="docs/telas/10-admin-clas.jpg" alt="Admin: clãs e estoque" width="860"></p>

### Envios de fama
<p align="center"><img src="docs/telas/11-admin-envios.jpg" alt="Admin: envios de fama" width="860"></p>

### Acesso restrito
<p align="center"><img src="docs/telas/12-login.jpg" alt="Login" width="860"></p>

---

## Como funciona

- **Front-end** em HTML, CSS e JavaScript puros (sem framework), uma página só, publicada no GitHub Pages.
- **Supabase** para login, banco Postgres e tempo real. Regras de acesso no próprio banco (RLS):
  cada um só lê o que pode, e só o admin master mexe nas contas.
- **PWA**: manifesto e *service worker* deixam o site instalável e rápido, com as telas guardadas no aparelho.
- **Notificações push** pelo padrão Web Push: uma *Edge Function* do Supabase envia para os aparelhos inscritos,
  e o próprio banco só entrega a lista para quem é admin.
- Gravação com **controle de versão**: se duas pessoas salvam ao mesmo tempo, ninguém sobrescreve o outro sem saber.
- O banco, a estrutura das tabelas e a lista de membros ficam num **repositório privado**.

---

<div align="center">
Desenvolvido por <b>Espindula</b> · <a href="https://g-espindula97.github.io">DVLA — Tecnologia sob medida</a>
</div>
