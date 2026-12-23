import fs from "fs";
import esbuild from "esbuild";

console.log("Aplicando correção segura no modal de limites...");

const cardsPath = "src/components/CardsTab.jsx";
let code = fs.readFileSync(cardsPath, "utf8");

// Localizar onde o modal de limites é renderizado: {limitsOpen && (
const modalStartIdx = code.indexOf("{limitsOpen && (");
if (modalStartIdx === -1) {
  console.error("Bloco {limitsOpen && ( não encontrado!");
  process.exit(1);
}

// Extrair a seção do modal de limites até o seu fechamento aproximado
const modalChunkEnd = code.indexOf("{/* Fim ou proximo bloco", modalStartIdx);
let modalChunk = code.slice(modalStartIdx, modalChunkEnd !== -1 ? modalChunkEnd : undefined);

// Substituir todo o topo antigo do modal dentro desse chunk por um cabeçalho padrão limpo
// Procuramos a div que contém o título "Limites dos Cartões"
const titleIdx = modalChunk.indexOf("Limites dos Cartões");
if (titleIdx !== -1) {
  const boxStart = modalChunk.lastIndexOf("<div", titleIdx);
  // Vamos fechar esta caixinha preta antiga e substituí-la pelo cabeçalho padrão unificado
  // Encontramos o final do cabeçalho antigo (onde estava o botão X anterior)
  const closeBtnAnchor = modalChunk.indexOf("X size", boxStart) !== -1 ? modalChunk.indexOf("X size", boxStart) : modalChunk.indexOf("size={18}", boxStart);
  const boxCloseEnd = modalChunk.indexOf("</div>", closeBtnAnchor) + 6;

  if (boxStart !== -1 && boxCloseEnd !== -1) {
    const perfectHeader = `
        <div className="w-full max-w-[370px] rounded-2xl border border-white/10 bg-zinc-950 p-5 space-y-4 shadow-2xl text-white max-h-[90vh] overflow-y-auto">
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

    modalChunk = modalChunk.slice(0, boxStart) + perfectHeader + modalChunk.slice(boxCloseEnd);
    
    // Atualizar no código principal
    code = code.slice(0, modalStartIdx) + modalChunk + (modalChunkEnd !== -1 ? code.slice(modalChunkEnd) : "");
    console.log("-> Topo do modal de limites reescrito com sucesso!");
  }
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
console.log("CardsTab.jsx salvo e validado!");
