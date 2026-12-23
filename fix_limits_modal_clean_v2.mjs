import fs from "fs";
import esbuild from "esbuild";

console.log("Aplicando correção limpa no cabeçalho do modal de limites...");

const cardsPath = "src/components/CardsTab.jsx";
let code = fs.readFileSync(cardsPath, "utf8");

// Localizar a string "Limites dos Cartões" e reescrever o topo de forma limpa
const targetStr = "Limites dos Cartões";
const idx = code.indexOf(targetStr);

if (idx !== -1) {
  // Encontrar o início da tag <div do cabeçalho que engloba o título
  const divHeaderStart = code.lastIndexOf("<div", idx);
  // Encontrar a tag de fechamento </div> logo após o botão de fechar (X)
  const closeBtnIdx = code.indexOf("X size", divHeaderStart) !== -1 ? code.indexOf("X size", divHeaderStart) : code.indexOf("size={18}", divHeaderStart);
  const divHeaderEnd = code.indexOf("</div>", code.indexOf("</button>", closeBtnIdx)) + 6;

  if (divHeaderStart !== -1 && divHeaderEnd !== -1) {
    const systemStandardHeader = `
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <h3 className="text-base font-bold text-white tracking-wide">
            Limites dos Cartões de Crédito
          </h3>
          <button
            type="button"
            onClick={() => setLimitsOpen(false)}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>
`;

    code = code.slice(0, divHeaderStart) + systemStandardHeader + code.slice(divHeaderEnd);
    console.log("-> Cabeçalho do modal reescrito com sucesso!");
  } else {
    console.error("Não foi possível delimitar o cabeçalho antigo.");
    process.exit(1);
  }
} else {
  console.error("String 'Limites dos Cartões' não encontrada.");
  process.exit(1);
}

// Validar sintaxe JSX com esbuild
try {
  esbuild.transformSync(code, { loader: "jsx" });
  console.log("-> Validação JSX: SUCESSO ABSOLUTO!");
} catch (err) {
  console.error("Erro de sintaxe JSX:", err.message);
  process.exit(1);
}

fs.writeFileSync(cardsPath, code);
console.log("CardsTab.jsx salvo com sucesso!");
