import { MONTHS, uid } from "./syncEngine";

export function exportTransactionsToCSV(transactions, year, month) {
  const headers = [
    "Ano", "Mês", "Tipo", "Descrição", "Valor", "Status",
    "Categoria", "Forma Pagamento", "Parcela", "Vencimento",
    "Recorrência", "Visibilidade", "Divisão", "Responsável"
  ];

  const rows = transactions.map((t) => [
    t.year,
    MONTHS[t.month] || t.month,
    t.kind === "income" ? "Ganho" : t.kind === "fixed" ? "Fixa" : "Variável",
    `"${String(t.description || "").replace(/"/g, '""')}"`,
    Number(t.amount || 0).toFixed(2).replace(".", ","),
    t.status,
    t.category || "",
    t.paymentMethod || "",
    t.installmentLabel || "",
    t.dueDay || "",
    t.recurrence || "",
    t.visibility === "private" ? "Privado" : "Compartilhado",
    t.splitMode === "author_100" ? "100% Autor" : t.splitMode === "custom" ? `${t.splitAuthorPct}/${100 - t.splitAuthorPct}` : "50/50",
    t.authorName || ""
  ]);

  const csvContent = "\uFEFF" + [headers.join(";"), ...rows.map((r) => r.join(";"))].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `finansync-${year}-${MONTHS[month] || "todos"}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseCSVImport(csvText, defaultYear, defaultMonth, currentUser) {
  const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return [];

  const sep = lines[0].includes(";") ? ";" : ",";
  const imported = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(sep).map((c) => c.replace(/^"|"$/g, "").trim());
    if (cols.length < 5) continue;

    const rawKind = (cols[2] || "").toLowerCase();
    const kind = rawKind.includes("ganho") ? "income" : rawKind.includes("fix") ? "fixed" : "variable";
    const parsedVal = parseFloat(String(cols[4] || "0").replace(/\./g, "").replace(",", ".")) || 0;
    const nowIso = new Date().toISOString();

    imported.push({
      id: uid(),
      year: Number(cols[0]) || defaultYear,
      month: MONTHS.indexOf((cols[1] || "").toUpperCase()) >= 0 ? MONTHS.indexOf(cols[1].toUpperCase()) : defaultMonth,
      kind,
      description: cols[3] || "Importado da Planilha",
      amount: parsedVal,
      status: cols[5] || (kind === "income" ? "Recebido" : "Pago"),
      category: cols[6] || "Outros",
      paymentMethod: cols[7] || "Pix",
      installmentLabel: cols[8] || "",
      dueDay: Number(cols[9]) || 10,
      recurrence: cols[10] || "Mensal",
      visibility: (cols[11] || "").toLowerCase().includes("priv") ? "private" : "shared",
      splitMode: "50_50",
      splitAuthorPct: 50,
      authorId: currentUser.id,
      authorName: currentUser.name,
      createdAt: nowIso,
      updatedAt: nowIso,
      history: [{ at: nowIso, by: currentUser.name, action: "Importado", detail: "Via CSV" }]
    });
  }

  return imported;
}
