# ADR-015: Adiamento da implantação on-premises

- **Status:** Aceito para o planejamento local; demanda 4 adiada
- **Data:** 01/12/2026
- **Decisores:** Desenvolvedor responsável pelo projeto
- **Apoio de IA:** Elaborado com apoio de IA a partir das decisões do desenvolvedor
- **Relacionamento:** Complementa as ADR-002, ADR-008 e ADR-011 com um limite explícito de implantação e atendimento. Não substitui o modelo de confiança da ADR-002.

## Contexto

O desafio não é apenas instalar containers em outra infraestrutura. A demanda também exige evidências com a mesma validade jurídica das produzidas no ambiente do Veridit. Sustentar garantias equivalentes exige considerar quem controla a execução e como terceiros podem verificar a captura.

## Requisitos e restrições relacionados

- [Nova demanda 4](../../novas-demandas.txt): infraestrutura e operação do cliente, equivalência jurídica e ausência de versões distintas.
- ADR-002: integridade, assinatura e auditabilidade das evidências.
- ADR-008: adaptadores e dependências externas.
- ADR-011: ambiente de execução e topologia service-based.
- O desenvolvedor aprovou o adiamento, não a exclusão definitiva da possibilidade técnica.

## Decisão

Adiar a demanda 4 e não oferecer implantação operada pela TI da instituição nesta evolução. Manter apenas a operação do produto pelo Veridit. A execução local de desenvolvimento e teste não constitui distribuição institucional suportada.

Instituições que exijam operação própria não serão atendidas nesta evolução. O requisito continua registrado na demanda original; seu adiamento precisa ser comunicado e negociado com o cliente.

Não escolher agora mecanismos de equivalência probatória, integrações externas ou distribuição on-premises. Se houver retomada, elaborar decisões técnicas específicas antes de prometer essas garantias.

## Metas de verificação

| Item | Critério de planejamento |
| :--- | :--- |
| Documentos de escopo e atendimento | Explicitam que a demanda 4 foi adiada |
| Execução com Docker Compose | Não é apresentada como oferta on-premises suportada |
| Afirmações jurídicas | Não prometem equivalência não validada nem invalidade automática de evidências externas |

## Alternativas consideradas

| Alternativa | Motivo da rejeição nesta etapa |
| :--- | :--- |
| Distribuir o mesmo software e presumir garantias equivalentes | Código igual não assegura operação, configuração e confiança equivalentes. |
| Assinatura ou carimbo de tempo como garantia suficiente | Isoladamente não comprovam origem e ausência de manipulação anterior da captura. |
| Construir já uma solução completa de confiança e distribuição | Acrescenta complexidade técnica, operacional e validação jurídica sem esforço e garantias demonstrados. |
| Excluir definitivamente on-premises | O desenvolvedor escolheu adiar, preservando possibilidade de reavaliação. |

## Justificativa

Um operador com privilégios suficientes pode controlar servidores, relógios, armazenamento, registros de auditoria e eventualmente chaves. Pode haver manipulação antes de calcular hashes ou assinar o manifesto. Hashes permitem detectar mudanças em relação a uma referência confiável; assinaturas demonstram o uso de uma chave. Nenhum desses mecanismos, isoladamente, comprova que o arquivo veio da origem alegada, no momento informado, sem manipulação anterior.

Um carimbo de tempo independente pode demonstrar que determinado hash existia em um momento. Não comprova sozinho a origem do conteúdo. Uma solução teria de avaliar controles independentes, custódia e revogação de chaves, referência temporal, auditoria, cadeia de custódia e procedimentos verificáveis, com validação jurídica das garantias declaradas.

Também seria necessário suportar instalação, atualização, compatibilidade de infraestrutura, backup, recuperação e incidentes em ambientes administrados por equipes diferentes. Usar o mesmo código evita forks, mas não assegura configuração, operação ou propriedades de segurança equivalentes.

O adiamento reduz essa complexidade técnica e operacional e evita prometer uma equivalência ainda não demonstrada. A avaliação de custo e prazo é qualitativa: não há estimativa medida. A operação centralizada permite controles uniformes, mas também exige proteção contra administradores privilegiados e não garante automaticamente um resultado judicial.

## Trade-offs

| Ganha-se | Perde-se / custo |
| :--- | :--- |
| Controle operacional mais uniforme | Não atende instituições que exijam infraestrutura própria. |
| Menor diversidade de ambientes a suportar | Mantém a operação dependente do Veridit. |
| Evita promessa de equivalência não demonstrada | A demanda 4 permanece pendente e precisa de negociação com o cliente. |

## Consequências

**Positivas**
- Limita a evolução a um modelo operacional conhecido, sem construir distribuição e suporte institucional agora.
- Preserva a possibilidade de retomar a demanda com critérios técnicos e jurídicos explícitos.

**Negativas / riscos**
- Instituições que exijam operação própria não serão atendidas nesta etapa.
- Operação centralizada também precisa de controles contra administradores privilegiados; o adiamento não elimina esse risco.

**Efeito nas decisões anteriores**

- **ADR-002:** preservar a captura no ambiente operado pelo Veridit e os mecanismos de integridade e auditoria. Não substituir o modelo de confiança para instalações independentes nesta etapa.
- **ADR-008:** não adicionar adaptadores externos de confiança ou identidade institucional apenas para viabilizar on-premises.
- **ADR-011:** manter execução local para desenvolvimento e teste. Docker Compose não representa distribuição institucional suportada.
- **Novas ADRs:** esta ADR registra o adiamento, não uma solução técnica de distribuição ou equivalência probatória.

**Condições para retomar**

Antes de incluir a demanda 4 novamente, definir modelo de ameaça, grau de autonomia e dependências externas permitidas, requisitos de infraestrutura, custódia das chaves, responsabilidades operacionais e critérios de verificação. Elaborar então ADRs específicas de distribuição e confiança, acompanhadas de validação jurídica e estimativa de esforço. Não presumir invalidade de toda evidência gerada fora do Veridit nem impossibilidade de construir uma solução futura.
