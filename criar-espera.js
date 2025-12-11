const admin = require("firebase-admin");
const serviceAccount = require("./chave-admin.json");

if (!admin.apps.length) {
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
}
const db = admin.firestore();

const espera = [
  { nome: "Carlos Pendente", curso: "Back-End", data: new Date() },
  { nome: "Julia Aguardando", curso: "Front-End", data: new Date() },
  { nome: "Roberto Fila", curso: "Back-End", data: new Date() }
];

async function criarEspera() {
  console.log("⏳ Gerando lista de espera...");
  for (const item of espera) {
    await db.collection("lista_espera").add({
      nomeInteressado: item.nome,
      cursoDesejado: item.curso,
      dataEntrada: item.data,
      prioridade: "NORMAL",
      status: "AGUARDANDO_VAGA"
    });
    console.log(`✅ Adicionado à espera: ${item.nome}`);
  }
}

criarEspera();