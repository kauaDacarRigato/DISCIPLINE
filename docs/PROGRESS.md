# Progresso

Primeira implementação: interface responsiva, autenticação por e-mail, tarefas, três slots de prioridade, agenda 24h, cópias de semana, repetições finitas, cache IndexedDB, fila de alterações, sincronização periódica e impressão. Banco externo Supabase com RLS e índice único por prioridade. PWA com manifesto e service worker inicial.

Pendentes: build/testes reais no Lovable, validação de OAuth Google e redirecionamentos, testes entre dois dispositivos e duas contas, revisão de conflitos, teste de instalação e offline, recorrência completa e exportação sem truncamento. A sincronização inicial usa consultas periódicas, não websocket. Não considerar lançamento 1.0 aprovado.
