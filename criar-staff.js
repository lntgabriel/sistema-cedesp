const admin = require("firebase-admin");
const serviceAccount = require("./chave-admin.json");

// Inicializa se não estiver rodando
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();
const auth = admin.auth();

// DADOS DA EQUIPE (Edite aqui se quiser mudar CPFs ou Senhas)
const equipe = [
  {
    nome: "Diretor Geraldo",
    cpf: "00000000001", // CPF fictício do Diretor
    senha: "senha123diretor",
    cargo: "DIRETOR" // Acesso Total
  },
  {
    nome: "Educadora Ana",
    cpf: "00000000002", // CPF fictício da Educadora
    senha: "senha123educador",
    cargo: "EDUCADOR" // Acesso Maior Parte
  }
];

async function criarStaff() {
  console.log("🚀 Criando usuários da equipe (Staff)...");

  for (const pessoa of equipe) {
    try {
      // 1. O Truque do Email Fantasma
      const emailFake = `${pessoa.cpf}@sistema.com`;

      // 2. Criar no Firebase Authentication (Login)
      // Verifica se já existe, se não, cria.
      let userRecord;
      try {
        userRecord = await auth.getUserByEmail(emailFake);
        console.log(`ℹ️ Usuário Auth já existe: ${pessoa.nome}`);
      } catch (e) {
        userRecord = await auth.createUser({
          email: emailFake,
          password: pessoa.senha,
          displayName: pessoa.nome
        });
        console.log(`✅ Usuário Auth criado: ${pessoa.nome}`);
      }

      // 3. Salvar no Firestore (Banco de Dados) na coleção 'usuarios_sistema'
      // Usamos o mesmo UID do login para facilitar a busca
      await db.collection("usuarios_sistema").doc(userRecord.uid).set({
        nome: pessoa.nome,
        cpf: pessoa.cpf,
        cargo: pessoa.cargo,
        emailFantasma: emailFake,
        criadoEm: admin.firestore.FieldValue.serverTimestamp()
      });

      console.log(`✅ Dados salvos no banco: ${pessoa.nome} como ${pessoa.cargo}`);

    } catch (error) {
      console.error(`❌ Erro ao criar ${pessoa.nome}:`, error.message);
    }
  }
  console.log("🏁 Processo finalizado!");
}

criarStaff();