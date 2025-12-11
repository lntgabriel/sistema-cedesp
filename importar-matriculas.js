const admin = require("firebase-admin");
const fs = require("fs");
const csv = require("csv-parser");

const serviceAccount = require("./chave-admin.json");

// Evita erro se já estiver inicializado
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

async function importarMatriculas() {
  const linhasCSV = [];

  console.log("⏳ Lendo CSV para gerar matrículas...");

  fs.createReadStream("alunos.csv")
    .pipe(csv())
    .on("data", (data) => linhasCSV.push(data))
    .on("end", async () => {
      console.log(`📂 CSV lido. Processando ${linhasCSV.length} matrículas...`);
      
      let salvos = 0;
      let erros = 0;

      for (const linha of linhasCSV) {
        try {
          const cpfAluno = linha.cpf.trim();
          
          // 1. Buscar o ID do Aluno usando o CPF
          const snapshot = await db.collection("alunos")
            .where("dadosPessoais.cpf", "==", cpfAluno) // Procura dentro do objeto dadosPessoais
            .limit(1)
            .get();

          if (snapshot.empty) {
            console.warn(`⚠️ Aluno com CPF ${cpfAluno} não encontrado no banco. Pulando...`);
            erros++;
            continue; // Pula para o próximo
          }

          // Pega o ID real do documento do aluno
          const alunoDoc = snapshot.docs[0];
          const alunoUid = alunoDoc.id; 

          // 2. Criar o Objeto de Matrícula (Seguindo o Manual)
          const novaMatricula = {
            alunoUid: alunoUid, // A chave estrangeira
            cursoDesejado: linha.cursoPrincipal.trim(), // Campo 69 do CSV
            status: "PENDENTE", // Padrão inicial
            dataCriacao: admin.firestore.FieldValue.serverTimestamp(),
            fotoDocumentoUrl: "" // Ainda não temos foto
          };

          // 3. Salvar na coleção 'matriculas'
          await db.collection("matriculas").add(novaMatricula);
          
          console.log(`✅ Matrícula criada para: ${linha.nome.trim()} em ${novaMatricula.cursoDesejado}`);
          salvos++;
          
        } catch (error) {
          console.error(`❌ Erro na linha do CPF ${linha.cpf}:`, error.message);
          erros++;
        }
      }

      console.log("\n========================================");
      console.log(`RELATÓRIO DE MATRÍCULAS:`);
      console.log(`✅ Criadas: ${salvos}`);
      console.log(`❌ Falhas: ${erros}`);
      console.log("========================================");
    });
}

importarMatriculas();