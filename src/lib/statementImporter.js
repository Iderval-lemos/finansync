function stripAccents(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function decodeEntities(str) {
  return String(str || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

export function parseAmountBR(raw) {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : 0;
  let s = String(raw || "")
    .trim()
    .replace(/R\$/gi, "")
    .replace(/\s+/g, "");
  if (!s) return 0;
  const neg = s.startsWith("-") || (s.startsWith("(") && s.endsWith(")"));
  s = s.replace(/[()-]/g, "").replace(/^\+/, "");
  if (s.includes(".") && s.includes(",")) {
    if (s.lastIndexOf(",") > s.lastIndexOf(".")) {
      s = s.replace(/\./g, "").replace(",", ".");
    } else {
      s = s.replace(/,/g, "");
    }
  } else if (s.includes(",")) {
    const parts = s.split(",");
    if (parts.length === 2 && parts[1].length <= 2) {
      s = s.replace(",", ".");
    } else {
      s = s.replace(/,/g, "");
    }
  }
  const n = parseFloat(s);
  if (Number.isNaN(n)) return 0;
  return neg ? -Math.abs(n) : n;
}

export function parseDateFlexible(raw, fallbackYear, fallbackMonth) {
  const s = String(raw || "").trim();
  const ofx = s.match(/^(\d{4})(\d{2})(\d{2})/);
  if (ofx) {
    return {
      year: parseInt(ofx[1], 10),
      month: Math.max(0, Math.min(11, parseInt(ofx[2], 10) - 1)),
      day: Math.max(1, Math.min(31, parseInt(ofx[3], 10)))
    };
  }
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) {
    return {
      year: parseInt(iso[1], 10),
      month: Math.max(0, Math.min(11, parseInt(iso[2], 10) - 1)),
      day: Math.max(1, Math.min(31, parseInt(iso[3], 10)))
    };
  }
  const br = s.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
  if (br) {
    let y = br[3] ? parseInt(br[3], 10) : fallbackYear;
    if (y < 100) y += 2000;
    return {
      year: y,
      month: Math.max(0, Math.min(11, parseInt(br[2], 10) - 1)),
      day: Math.max(1, Math.min(31, parseInt(br[1], 10)))
    };
  }
  return { year: fallbackYear, month: fallbackMonth, day: 10 };
}

const CATEGORY_RULES = [
  { cat: "Mercado", words: ["mercado", "supermerc", "atacad", "assai", "carrefour", "pao de acucar", "hortifruti", "sacolao", "hipermerc"] },
  { cat: "Restaurante", words: ["ifood", "rappi", "uber eats", "restaur", "lanchon", "padaria", "cafe", "burger", "pizza", "sushi", "mcdonald", "starbucks", "acai"] },
  { cat: "Transporte", words: ["uber", "99app", "99*", "posto", "combust", "gasolin", "etanol", "shell", "ipiranga", "estacion", "pedagio", "sem parar", "veloe", "onibus", "metro", "passagem"] },
  { cat: "Saúde", words: ["farmac", "drogari", "drogasil", "pacheco", "droga raia", "droga ", "hospital", "clinica", "medic", "odonto", "dentist", "laborat", "unimed", "consulta"] },
  { cat: "Moradia", words: ["aluguel", "condomin", "energia", "enel", "cemig", "cpfl", "copel", "light", "sabesp", "sanepar", "internet", "vivo", "claro", "tim ", "gas "] },
  { cat: "Educação", words: ["escola", "faculd", "curso", "udemy", "alura", "livro", "livraria", "papelaria", "estacio", "universid"] },
  { cat: "Lazer", words: ["netflix", "spotify", "disney", "hbo", "prime video", "cinema", "ingresso", "steam", "playstation", "xbox", "hotel", "airbnb", "viagem", "show "] },
  { cat: "Compras", words: ["amazon", "mercado livre", "mercadolivre", "shopee", "shein", "magalu", "magazine", "americanas", "casas bahia", "renner", "riachuelo", "zara", "nike", "adidas", "apple"] }
];

export function guessCategory(description, categories = [], fallback = "Outros") {
  const norm = stripAccents(description);
  const avail = Array.isArray(categories) && categories.length > 0 ? categories : [];
  const findCat = (wanted) => avail.find((c) => stripAccents(c) === stripAccents(wanted)) || wanted;

  for (const rule of CATEGORY_RULES) {
    if (rule.words.some((w) => norm.includes(w))) {
      return findCat(rule.cat);
    }
  }
  return findCat(fallback);
}

function getOfxTag(block, tag) {
  const re = new RegExp(`<${tag}>([^<\\r\\n]+)`, "i");
  const m = block.match(re);
  return m ? decodeEntities(m[1].trim()) : "";
}

export function parseOFX(text, { mode = "statement", categories = [], fallbackYear, fallbackMonth }) {
  const blocks = String(text || "").split(/<STMTTRN>/i).slice(1);
  const rows = [];
  blocks.forEach((rawBlock, idx) => {
    const block = rawBlock.split(/<\/STMTTRN>/i)[0] || rawBlock;
    const rawAmt = getOfxTag(block, "TRNAMT");
    const amt = parseAmountBR(rawAmt);
    if (!amt) return;
    const dtRaw = getOfxTag(block, "DTPOSTED");
    const dt = parseDateFlexible(dtRaw, fallbackYear, fallbackMonth);
    const name = getOfxTag(block, "NAME");
    const memo = getOfxTag(block, "MEMO");
    const description = (memo && name && !memo.toLowerCase().includes(name.toLowerCase()) ? `${name} - ${memo}` : memo || name || "Lançamento").slice(0, 120);
    const fitid = getOfxTag(block, "FITID") || `ofx-${idx}-${dtRaw}-${amt}`;

    const isInvoicePayment = /pagamento\s*(de\s*)?fatura|pag\s*fatura|pagamento\s+recebido/i.test(description);
    let kind = "variable";
    if (mode === "statement") {
      kind = amt > 0 ? "income" : "variable";
    } else {
      kind = isInvoicePayment ? "income" : "variable";
    }

    rows.push({
      uid: fitid,
      day: dt.day,
      month: dt.month,
      year: dt.year,
      description,
      amount: Math.abs(amt),
      kind,
      category: kind === "income" ? (categories.includes("Outros") ? "Outros" : categories[0] || "Outros") : guessCategory(description, categories, mode === "card" ? "Compras" : "Outros"),
      selected: !isInvoicePayment,
      isPaymentSkip: isInvoicePayment
    });
  });
  return rows;
}

function splitCsvLine(line, sep) {
  const out = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === sep && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export function parseCSV(text, { mode = "statement", categories = [], fallbackYear, fallbackMonth }) {
  const clean = String(text || "").replace(/^\uFEFF/, "");
  const lines = clean.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const sample = lines[0];
  const sep =
    (sample.match(/;/g) || []).length >= (sample.match(/,/g) || []).length &&
    (sample.match(/;/g) || []).length > 0
      ? ";"
      : (sample.match(/\t/g) || []).length > 2
      ? "\t"
      : ",";

  const headers = splitCsvLine(lines[0], sep).map(stripAccents);
  const findCol = (names) => headers.findIndex((h) => names.some((n) => h === n || h.includes(n)));

  let dateIdx = findCol(["data", "date", "vencimento", "lancamento", "dt"]);
  let descIdx = findCol(["descricao", "estabelecimento", "title", "titulo", "historico", "memo", "nome"]);
  let amtIdx = findCol(["valor", "amount", "value", "quantia", "preco", "total"]);
  let catIdx = findCol(["categoria", "category"]);

  if (dateIdx === -1) dateIdx = 0;
  if (amtIdx === -1) amtIdx = headers.length - 1;
  if (descIdx === -1) descIdx = headers.length >= 3 ? 1 : 0;

  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i], sep);
    if (cols.length < 2) continue;
    const rawDesc = (cols[descIdx] || "").replace(/^"|"$/g, "").trim();
    const rawAmt = cols[amtIdx];
    const amt = parseAmountBR(rawAmt);
    if (!amt || !rawDesc) continue;
    if (/^(saldo\s*(anterior|atual|total)|total\s+da\s+fatura)$/i.test(rawDesc)) continue;

    const dt = parseDateFlexible(cols[dateIdx], fallbackYear, fallbackMonth);
    const isInvoicePayment = /pagamento\s*(de\s*)?fatura|pagamento\s+recebido/i.test(rawDesc);

    let kind = "variable";
    if (mode === "statement") {
      kind = amt > 0 ? "income" : "variable";
    } else {
      kind = isInvoicePayment ? "income" : "variable";
    }

    const csvCat = catIdx !== -1 ? (cols[catIdx] || "").trim() : "";
    const matchedCsvCat = csvCat
      ? categories.find((c) => stripAccents(c) === stripAccents(csvCat))
      : null;

    rows.push({
      uid: `csv-${i}-${dt.year}-${dt.month}-${dt.day}-${amt}`,
      day: dt.day,
      month: dt.month,
      year: dt.year,
      description: rawDesc.slice(0, 120),
      amount: Math.abs(amt),
      kind,
      category: matchedCsvCat || (kind === "income" ? (categories.includes("Outros") ? "Outros" : categories[0] || "Outros") : guessCategory(rawDesc, categories, mode === "card" ? "Compras" : "Outros")),
      selected: !isInvoicePayment,
      isPaymentSkip: isInvoicePayment
    });
  }
  return rows;
}

export function markDuplicates(parsedRows, existingTransactions = [], overrideTarget = null) {
  const seenKeys = new Set(
    (existingTransactions || []).map((tx) => {
      const desc = stripAccents(tx?.description || "").replace(/\s+/g, " ");
      const amt = Math.abs(Number(tx?.amount || 0)).toFixed(2);
      return `${Number(tx?.year)}|${Number(tx?.month)}|${amt}|${desc}`;
    })
  );
  return parsedRows.map((r) => {
    const y = overrideTarget ? overrideTarget.year : r.year;
    const m = overrideTarget ? overrideTarget.month : r.month;
    const desc = stripAccents(r.description).replace(/\s+/g, " ");
    const amt = Math.abs(Number(r.amount || 0)).toFixed(2);
    const key = `${Number(y)}|${Number(m)}|${amt}|${desc}`;
    const isDuplicate = seenKeys.has(key);
    return {
      ...r,
      isDuplicate,
      selected: isDuplicate ? false : r.selected
    };
  });
}

export async function readStatementFileText(file) {
  const buf = await file.arrayBuffer();
  const utf8 = new TextDecoder("utf-8").decode(buf);
  if (utf8.includes("\uFFFD")) {
    try {
      return new TextDecoder("windows-1252").decode(buf);
    } catch {
      return utf8;
    }
  }
  return utf8;
}
