# GORDINHO DU7

Bot e loja de produtos digitais pelo Telegram.

## Estrutura inicial

- `api/health.js`: verifica se o serviço está online.
- `api/telegram.js`: recebe mensagens e botões do Telegram por webhook.
- `api/setup-webhook.js`: configura o webhook do Telegram com autenticação.
- `.env.example`: lista as variáveis necessárias.

## Publicação na Vercel

1. Importe este repositório na Vercel.
2. Configure as variáveis de ambiente:
   - `TELEGRAM_BOT_TOKEN`
   - `TELEGRAM_WEBHOOK_SECRET`
   - `SETUP_SECRET`
   - `TELEGRAM_SUPPORT_USERNAME` (opcional)
3. Faça o deploy.
4. Envie uma requisição POST para `/api/setup-webhook` com o cabeçalho `Authorization: Bearer SEU_SETUP_SECRET`.
5. Abra o bot no Telegram e envie `/start`.

Gere valores fortes e diferentes para `TELEGRAM_WEBHOOK_SECRET` e `SETUP_SECRET`. Nunca coloque tokens reais no GitHub.

## Próximas etapas

- Cadastro de produtos e arquivos.
- Integração de cobrança Pix.
- Confirmação de pagamento por webhook do provedor.
- Entrega automática e registro dos pedidos.

**Importante:** a entrega de arquivos e o pagamento ainda não estão ativados nesta versão inicial. Só serão liberados após a integração e os testes de confirmação do Pix.


## Ofertas automáticas no canal

- O endpoint `/api/cron/offers` publica uma oferta diária no canal configurado em `TELEGRAM_CHANNEL_USERNAME`.
- O horário padrão é 10h de Brasília (13h UTC).
- O bot precisa ser administrador do canal e ter permissão para publicar mensagens.
- As publicações alternam entre Spotify Premium e IPTV FLOW e levam o cliente diretamente ao produto correspondente no bot.
- Configure `CRON_SECRET` como variável sensível na Vercel. O projeto já usa essa variável para proteger a chamada do cron.
- O comando `/promocoes` no bot mostra a mesma oferta do dia.
