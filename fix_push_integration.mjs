import fs from "fs";
import esbuild from "esbuild";

const appPath = "src/App.jsx";
let code = fs.readFileSync(appPath, "utf8");

// Conectar a chamada da Edge Function dentro do pushSharedNotif
if (code.includes("function pushSharedNotif(item) {") && !code.includes("supabase.functions.invoke('send-push'")) {
  const pushFnIdx = code.indexOf("function pushSharedNotif(item) {");
  const fnEnd = code.indexOf("}", pushFnIdx);
  
  const pushCall = `
    // Dispara o Push Nativo via Edge Function do Supabase
    if (workspace?.id && item.message) {
      supabase.functions.invoke('send-push', {
        body: {
          action: 'notify',
          workspace_id: workspace.id,
          actor_id: currentUser?.id,
          title: item.title,
          message: item.message
        }
      }).catch(console.error);
    }
  `;
  
  code = code.slice(0, fnEnd) + pushCall + code.slice(fnEnd);
  console.log("-> Notificações via Edge Function (Push) integradas!");
}

// Validar JSX antes de salvar
esbuild.transformSync(code, { loader: "jsx" });
fs.writeFileSync(appPath, code);

// Opcional: Adicionar agendamento diário de verificação de contas a vencer (para rodar no GitHub Actions)
console.log("-> src/App.jsx atualizado e validado!");
