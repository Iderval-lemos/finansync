import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle2,
  CreditCard,
  LayoutDashboard,
  PartyPopper,
  PiggyBank,
  Receipt,
  Rocket,
  Settings,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  X
} from "lucide-react";

const STEPS = [
  {
    id: "welcome",
    badge: "Boas-vindas",
    title: "Bem-vindo(a) ao FinanSync!",
    subtitle: "Seu controle financeiro completo, simples e em tempo real.",
    icon: Sparkles,
    accent: "#10B981",
    showLogo: true,
    items: [
      {
        icon: Calendar,
        title: "Sempre no mês atual",
        text: "Toda vez que você abrir o app, ele inicia automaticamente no mês e ano reais de hoje. Você pode navegar livremente por qualquer mês e ano na barra superior."
      },
      {
        icon: Receipt,
        title: "Atalhos no topo",
        text: "Use + Novo Lançamento para registrar qualquer movimentação, 📅 para ver o calendário do mês, 🔔 para notificações compartilhadas e ⚙️ para configurações."
      },
      {
        icon: ShieldCheck,
        title: "Salvo",
        text: "Seus dados ficam sincronizados com segurança e podem ser acessados do celular ou computador."
      }
    ],
    tip: "Você pode rever este tutorial quando quiser lá na aba Configurações → Ver tutorial do aplicativo."
  },
  {
    id: "dashboard",
    badge: "Aba Dashboard",
    title: "Visão Geral das suas Finanças",
    subtitle: "Entenda sua saúde financeira em segundos.",
    icon: LayoutDashboard,
    accent: "#34D399",
    items: [
      {
        icon: TrendingUp,
        title: "Projeção de Gastos do Mês",
        text: "Acompanhe em tempo real o que já foi pago, o que falta pagar, o total de Despesas Fixas e de Despesas Variáveis."
      },
      {
        icon: Target,
        title: "Caixinha \"Usado (%)\"",
        text: "Mostra exatamente qual porcentagem da sua renda do mês já está comprometida em fixas + variáveis/cartões: verde (<70%), amarelo (70–99%) e vermelho (100%+)."
      },
      {
        icon: Settings,
        title: "Limites por Categoria",
        text: "Clique em \"Editar limites\" para definir tetos de gastos (ex.: Mercado, Lazer, Transporte) e acompanhar a evolução de cada um."
      }
    ],
    tip: "O Resumo Anual também mostra a soma completa de entradas, saídas e saldo do ano inteiro."
  },
  {
    id: "transactions",
    badge: "Aba Lançamentos",
    title: "Ganhos, Fixas e Variáveis",
    subtitle: "Cadastre e gerencie tudo com praticidade.",
    icon: Receipt,
    accent: "#22D3EE",
    items: [
      {
        icon: CheckCircle2,
        title: "Marque como Pago ou Recebido",
        text: "Com um toque no status você confirma pagamentos e recebimentos — todos os totais e gráficos se atualizam automaticamente."
      },
      {
        icon: Calendar,
        title: "Lançamentos recorrentes",
        text: "Ao cadastrar uma conta fixa (ex.: Aluguel, Internet), escolha por quantos meses repetir. Depois, se precisar editar ou excluir, dá para aplicar só no mês ou na série inteira."
      },
      {
        icon: Users,
        title: "Compartilhado ou Privado",
        text: "Defina em cada lançamento se ele é compartilhado com a outra pessoa da conta ou privado (visível só para você)."
      }
    ],
    tip: "Use a busca e os filtros do topo para encontrar rapidamente qualquer conta do mês."
  },
  {
    id: "cards",
    badge: "Aba Cartões",
    title: "Controle Total de Cartões",
    subtitle: "Faturas, parcelas, limites e projeção futura.",
    icon: CreditCard,
    accent: "#FBBF24",
    items: [
      {
        icon: CreditCard,
        title: "Nova Compra Parcelada",
        text: "Escolha o cartão (com logo do banco), informe a descrição, valor e se ele é o \"Valor total (divide)\" ou o \"Valor da parcela\". Selecione as parcelas, categoria e o mês da 1ª fatura."
      },
      {
        icon: TrendingUp,
        title: "Projeção de 6 Meses",
        text: "O gráfico mostra quanto das suas próximas 6 faturas já está comprometido com parcelas futuras — ótimo para evitar surpresas."
      },
      {
        icon: Settings,
        title: "Definir Limites & Novo Cartão",
        text: "Clique em \"Definir Limites\" para informar o limite de cada banco e acompanhar a barra de uso. Não achou seu banco? Use \"+ Cadastrar Novo Cartão\"!"
      }
    ],
    tip: "Todas as compras no cartão entram automaticamente em Despesas Variáveis e no Calendário."
  },
  {
    id: "planning",
    badge: "Aba Planejamento",
    title: "Metas, Cofrinhos e Dívidas",
    subtitle: "Transforme planos em conquistas reais.",
    icon: PiggyBank,
    accent: "#A78BFA",
    items: [
      {
        icon: Target,
        title: "Crie objetivos com prazo",
        text: "Escolha entre Meta, Cofrinho ou Dívida, defina título, valor alvo, valor atual e a data pelo calendário integrado no estilo do sistema."
      },
      {
        icon: Sparkles,
        title: "Aportes rápidos",
        text: "Use os botões +R$ 50, +R$ 100, +R$ 200, +R$ 500 ou +R$ 1.000 (ou digite qualquer valor) para atualizar seu progresso em um clique."
      },
      {
        icon: PartyPopper,
        title: "Comemoração ao atingir 100%",
        text: "Quando uma meta, cofrinho ou dívida chega a 100%, ela recebe o selo especial e estoura fogos coloridos dentro da própria caixinha!"
      }
    ],
    tip: "Use os cofrinhos para reserva de emergência, viagens ou compras grandes sem depender de cartão."
  },
  {
    id: "calendar",
    badge: "Calendário Mensal",
    title: "Cronograma do Mês em Ordem",
    subtitle: "Nunca mais esqueça uma data de vencimento.",
    icon: Calendar,
    accent: "#34D399",
    items: [
      {
        icon: Calendar,
        title: "Visão completa logo ao abrir",
        text: "Ao clicar no ícone 📅 no topo, você vê imediatamente a lista de ganhos, contas a pagar, faturas e metas em ordem cronológica (do dia 1 ao 31)."
      },
      {
        icon: CheckCircle2,
        title: "Resumo financeiro no topo",
        text: "Veja na hora o total de Ganhos Previstos, Contas & Cartões e o Saldo Previsto do mês inteiro."
      },
      {
        icon: ArrowRight,
        title: "Navegue entre meses",
        text: "Clique em qualquer dia para filtrar só aquela data, ou use as setas < e > para conferir meses passados e futuros."
      }
    ],
    tip: "Os pontinhos coloridos no mini calendário mostram ganhos (verde), contas (rosa), cartões (amarelo) e metas (azul)."
  },
  {
    id: "shared",
    badge: "Conta Compartilhada",
    title: "Finanças a Dois + Notificações 🔔",
    subtitle: "Transparência total em tempo real.",
    icon: Bell,
    accent: "#FB7185",
    items: [
      {
        icon: Users,
        title: "Como ativar o Modo Casal",
        text: "Para usar a conta compartilhada, vá em Configurações, selecione o modo Casal e clique em Salvar alterações. Depois é só abrir a aba Casal para gerar ou digitar o código de conexão."
      },
      {
        icon: Bell,
        title: "Notificações inteligentes",
        text: "Sempre que alguém da conta compartilhada lançar, editar, pagar ou excluir um gasto, ganho, compra no cartão (dizendo qual cartão foi!) ou meta/cofrinho/dívida, a outra pessoa é avisada no sininho."
      },
      {
        icon: Users,
        title: "Sem barulho desnecessário",
        text: "Quem fez o lançamento não recebe aviso dele mesmo. Mudanças de tema, configurações ou itens privados nunca geram notificação."
      },
      {
        icon: CheckCircle2,
        title: "Funciona ao vivo e offline",
        text: "Se a outra pessoa estiver online, o aviso chega na hora. Se abrir o app mais tarde, todas as novidades estarão salvas no sininho."
      }
    ],
    tip: "Clique nas notificações do sininho para marcá-las como lidas ou use \"Marcar lidas\" / \"Limpar\"."
  },
  {
    id: "settings",
    badge: "Configurações & Segurança",
    title: "Seu Perfil, Dados e Segurança",
    subtitle: "Tudo protegido, organizado e sob o seu controle.",
    icon: Settings,
    accent: "#10B981",
    items: [
      {
        icon: Users,
        title: "Seu Perfil (modo visualização)",
        text: "Define nome, moeda (BRL/USD/EUR), dia de recebimento, renda de referência, meta de economia (%) e objetivo principal. Tudo fica travado em leitura e só abre ao clicar em 'Editar perfil' — após clicar em 'Salvar configurações', as caixinhas somem novamente."
      },
      {
        icon: Settings,
        title: "Conversor de Moedas, CSV/OFX & Backup",
        text: "Em Cotação & Conversor (10 moedas) você acompanha em tempo real quanto vale R$ 1 em Dólar, Euro, Libra, Iene, Franco, Dólar Canadense, Australiano, Yuan e Peso Argentino — com atualização automática a cada 1 minuto e conversão nos dois sentidos. Em Gerenciamento de Dados você importa extratos e faturas (.csv/.ofx) com detecção de duplicatas, faz Backup (.json), Restaura (.json), Preenche Exemplos ou Zera Lançamentos."
      },
      {
        icon: ShieldCheck,
        title: "Segurança & Suporte",
        text: "Contas novas exigem e-mail confirmado e senha forte (mín. 8 caracteres, maiúscula e símbolo). Esqueceu a senha? Use o botão na tela de login para receber um código no e-mail. Suporte: contato.finansync@gmail.com."
      }
    ],
    tip: "As preferências do seu perfil ficam salvas e sincronizam automaticamente em qualquer aparelho."
  },
  {
    id: "done",
    badge: "Tudo Pronto!",
    title: "Agora é só começar 🚀",
    subtitle: "Três passos rápidos para organizar seu mês hoje mesmo.",
    icon: Rocket,
    accent: "#34D399",
    items: [
      {
        icon: TrendingUp,
        title: "1. Cadastre seus ganhos do mês",
        text: "Informe seu salário e outras entradas para liberar o cálculo automático da porcentagem \"Usado\" no Dashboard."
      },
      {
        icon: Receipt,
        title: "2. Adicione suas despesas fixas e cartões",
        text: "Lance aluguel, contas recorrentes e compras no cartão para ver seu Calendário e a Projeção de 6 meses ganharem vida."
      },
      {
        icon: PiggyBank,
        title: "3. Defina pelo menos 1 meta ou cofrinho",
        text: "Acompanhe seu progresso até 100% — e prepare-se para os fogos coloridos!"
      }
    ],
    tip: "Lembrete: você pode instalar o FinanSync na tela inicial do celular pelo menu do navegador para abrir como aplicativo."
  }
];

export function OnboardingTutorial({ open, onFinish, isDark = true, hasTransactions = false, onStartFirstTx }) {
  const [stepIdx, setStepIdx] = useState(0);
  const bodyRef = useRef(null);

  useEffect(() => {
    if (open) {
      setStepIdx(0);
    }
  }, [open]);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [stepIdx]);

  useEffect(() => {
    if (!open) return;
    function onKey(e) {
      if (e.key === "Escape") onFinish?.();
      else if (e.key === "ArrowRight") setStepIdx((i) => (i < STEPS.length - 1 ? i + 1 : i));
      else if (e.key === "ArrowLeft") setStepIdx((i) => (i > 0 ? i - 1 : i));
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onFinish]);

  if (!open) return null;

  const step = STEPS[stepIdx];
  const StepIcon = step.icon;
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === STEPS.length - 1;
  const progressPct = ((stepIdx + 1) / STEPS.length) * 100;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Tutorial do FinanSync"
    >
      <div
        className={`w-full max-w-xl max-h-[92vh] rounded-3xl border shadow-2xl flex flex-col overflow-hidden ${
          isDark
            ? "bg-[#121916] border-[#2A3832] text-[#EAE6DC]"
            : "bg-white border-zinc-200 text-zinc-900"
        }`}
      >
        {/* Barra superior de progresso */}
        <div className="h-1.5 w-full bg-white/10 shrink-0">
          <div
            className="h-full bg-emerald-500 transition-all duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Cabeçalho */}
        <div className={`px-5 sm:px-6 pt-4 pb-3 border-b flex items-center justify-between gap-3 shrink-0 ${isDark ? "border-white/10" : "border-zinc-200"}`}>
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] font-bold tracking-wide truncate">
              {step.badge}
            </span>
            <span className="text-[11px] opacity-65 font-semibold shrink-0">
              Passo {stepIdx + 1} de {STEPS.length}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isLast && (
              <button
                type="button"
                onClick={onFinish}
                className="text-xs font-semibold text-zinc-400 hover:text-emerald-400 transition cursor-pointer px-2 py-1 rounded-lg bg-transparent border-transparent"
              >
                Pular tutorial
              </button>
            )}
            <button
              type="button"
              onClick={onFinish}
              title="Fechar tutorial"
              className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition cursor-pointer bg-transparent border-transparent"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Conteúdo rolável */}
        <div ref={bodyRef} className="px-5 sm:px-6 py-5 overflow-y-auto flex-1 space-y-5">
          {/* Topo visual do passo */}
          <div className="text-center space-y-2">
            {step.showLogo ? (
              <img
                src={`${import.meta.env.BASE_URL}logo-finansync.png?v=3`}
                alt="FinanSync"
                className="w-16 h-16 rounded-2xl mx-auto object-cover border border-emerald-500/40 shadow-lg shadow-emerald-500/25"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            ) : (
              <div
                className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center border shadow-lg"
                style={{
                  backgroundColor: `${step.accent}1A`,
                  borderColor: `${step.accent}55`,
                  color: step.accent
                }}
              >
                <StepIcon size={28} />
              </div>
            )}

            <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">{step.title}</h2>
            <p className="text-xs sm:text-sm opacity-75 max-w-md mx-auto leading-relaxed">
              {step.subtitle}
            </p>
          </div>

          {/* Lista de recursos do passo */}
          <div className="space-y-2.5">
            {step.items.map((item, idx) => {
              const ItemIcon = item.icon;
              return (
                <div
                  key={idx}
                  className={`p-3.5 rounded-2xl border flex items-start gap-3 ${
                    isDark
                      ? "bg-[#17211D] border-[#26342E]"
                      : "bg-zinc-50 border-zinc-200"
                  }`}
                >
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                    style={{
                      backgroundColor: `${step.accent}1F`,
                      color: step.accent
                    }}
                  >
                    <ItemIcon size={18} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xs sm:text-sm font-bold leading-snug">{item.title}</h3>
                    <p className="text-xs opacity-75 mt-0.5 leading-relaxed">{item.text}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Dica final do passo */}
          {step.tip && (
            <div className="p-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 flex items-start gap-2.5">
              <Sparkles size={15} className="text-emerald-400 shrink-0 mt-0.5" />
              <p className="text-[11px] sm:text-xs text-emerald-200/95 leading-relaxed">
                <strong className="text-emerald-300">Dica:</strong> {step.tip}
              </p>
            </div>
          )}
        </div>

        {/* Rodapé com indicadores e navegação */}
        <div className={`px-5 sm:px-6 py-4 border-t flex flex-col gap-3 shrink-0 ${isDark ? "border-white/10 bg-[#0E1412]/70" : "border-zinc-200 bg-zinc-50"}`}>
          {/* Bolinhas indicadoras clicáveis */}
          <div className="flex items-center justify-center gap-1.5">
            {STEPS.map((s, idx) => {
              const active = idx === stepIdx;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStepIdx(idx)}
                  aria-label={`Ir para passo ${idx + 1}: ${s.badge}`}
                  className={`h-2 rounded-full transition-all cursor-pointer border-transparent ${
                    active
                      ? "w-6 bg-emerald-500"
                      : idx < stepIdx
                      ? "w-2 bg-emerald-500/45"
                      : "w-2 bg-white/20 hover:bg-white/40"
                  }`}
                />
              );
            })}
          </div>

          {/* Botões Voltar / Pular / Próximo */}
          {isLast ? (
            <div className="flex flex-col gap-2.5 w-full">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
                <button
                  type="button"
                  onClick={() => {
                  if (isLast) onFinish?.();
                  else setStepIdx((i) => Math.min(STEPS.length - 1, i + 1));
                }}
                  className="w-full h-11 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0F1412] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition cursor-pointer shadow-lg shadow-emerald-500/20"
                >
                  <span>Começar a usar!</span>
                  <Rocket size={15} className="shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={onStartFirstTx}
                  className="w-full h-11 px-3 rounded-xl border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition cursor-pointer"
                >
                  <Sparkles size={15} className="shrink-0" />
                  <span>Criar meu primeiro lançamento agora</span>
                </button>
              </div>
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                  className="h-9 px-5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <ArrowLeft size={14} className="shrink-0" />
                  <span>Voltar</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2.5">
            <button
              type="button"
              disabled={isFirst}
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              className="h-10 px-4 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ArrowLeft size={15} />
              <span>Voltar</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (isLast) onFinish?.();
                  else setStepIdx((i) => Math.min(STEPS.length - 1, i + 1));
                }}
                className="h-10 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0F1412] text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer shadow-lg shadow-emerald-500/20"
              >
                <span>{isLast ? "Começar a usar!" : "Próximo"}</span>
                {!isLast ? <ArrowRight size={15} /> : <Rocket size={15} />}
              </button>
            </div>

            {isLast && !hasTransactions && onStartFirstTx && (
              <button
                type="button"
                onClick={onStartFirstTx}
                className="w-full h-10 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Sparkles size={15} />
                <span>Criar meu primeiro lançamento agora</span>
              </button>
            )}
          </div>
          )}
        </div>
      </div>
    </div>
  );
}
