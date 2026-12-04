# Progresso

Primeira implementação: interface responsiva, autenticação por e-mail, tarefas, três slots de prioridade, agenda 24h, cópias de semana, repetições finitas, cache IndexedDB, fila de alterações, sincronização Realtime e impressão. Banco externo Supabase com RLS e índice único por prioridade. PWA com manifesto e service worker inicial.

Pendentes: build/testes reais no Lovable, validação de OAuth Google e redirecionamentos, testes entre dois dispositivos e duas contas, revisão de conflitos, teste de instalação e offline, recorrência completa e exportação sem truncamento. Realtime via WebSocket autenticado, com reconexão e recuperação de alterações pendentes; validação entre dois dispositivos ainda necessária. Não considerar lançamento 1.0 aprovado.

## Revisão de interface

Blocos de agenda proporcionais aos minutos, incluindo virada de dia e sobreposições. Cabeçalho simplificado, data destacada, frase solicitada e sincronização invisível. Testes de layout adicionados.

## Aparência

Tema Ivory Vintage (marfim e bege) e Dark Vintage disponíveis em Ajustes. Preferência local por dispositivo, reaplicada no próximo acesso, sem modificar dados da conta.
