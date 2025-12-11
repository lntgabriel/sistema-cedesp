const admin = require("firebase-admin");
const fs = require("fs");
const csv = require("csv-parser");

// --- CONFIGURAÇÃO ---
const serviceAccount = require("./chave-admin.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

async function importar() {
  const alunos = [];

  console.log("⏳ Lendo o arquivo CSV Gigante...");

  fs.createReadStream("alunos.csv")
    .pipe(csv())
    .on("data", (data) => alunos.push(data))
    .on("end", async () => {
      console.log(`📂 Leitura finalizada! ${alunos.length} registros encontrados.`);
      console.log("🚀 Iniciando envio ORGANIZADO para o Firebase...");

      let salvos = 0;
      let erros = 0;

      for (const linha of alunos) {
        try {
          // Aqui a mágica acontece: Organizamos a bagunça do CSV em grupos lógicos
          const novoAluno = {
            
            // 1. DADOS PESSOAIS
            dadosPessoais: {
              criteriosFoto: linha.criteriosFoto, // Campo 1
              racaCor: linha.raca,                // Campo 2
              genero: linha.genero,               // Campo 3
              dataNascimento: linha.dataNasc,     // Campo 5
              idade: linha.idade,                 // Campo 8
              nacionalidade: linha.nacionalidade, // Campo 9
              cpf: linha.cpf,                     // Campo 7
              rg: linha.rg,                       // Campo 10
              numeroNis: linha.nis,               // Campo 6
              estadoCivil: linha.estadoCivil,     // Campo 12
              filhos: {                           // Campo 11
                 tem: linha.temFilho,
                 qtd: linha.qtdFilhos
              }
            },

            // 2. CONTATO & ENDEREÇO
            contato: {
              email: linha.email,                 // Campo 16
              telefone: linha.telefone,           // Campo 17
              recadoCom: linha.recadoCom          // Campo 17 (parte 2)
            },
            endereco: {
              logradouro: linha.rua,              // Campo 13
              numero: linha.numero,               // Campo 14
              complemento: linha.complemento,     // Campo 14 (parte 2)
              bairro: linha.bairro,               // Campo 15
              cidade: linha.cidade,               // Campo 15
              cep: linha.cep,                     // Campo 15
              pontoReferencia: linha.pontoRef     // Campo 15
            },

            // 3. UNIFORME & EPI
            uniforme: {
              jaleco: linha.tamJaleco,            // Campo 18
              camiseta: linha.tamCamiseta,        // Campo 18
              luva: linha.tamLuva,                // Campo 19
              oculos: linha.tipoOculos,           // Campo 20
              calcado: linha.calcado              // Campo 21
            },

            // 4. FAMÍLIA & SOCIOECONÔMICO
            familia: {
              pai: linha.nomePai,                 // Campo 25
              mae: linha.nomeMae,                 // Campo 25
              responsavel: {
                nome: linha.nomeResponsavel,      // Campo 25
                cpf: linha.cpfResponsavel,        // Campo 27
                parentesco: linha.grauParentesco, // Campo 26
                ocupacao: linha.ocupacaoResponsavel, // Campo 26
                contato: linha.contatoResponsavel // Campo 39
              },
              moradoresCasa: linha.qtdPessoasCasa, // Campo 28
              comQuemMora: linha.comQuemMora       // Campo 37
            },
            socioeconomico: {
              rendaFamiliar: linha.rendaFamiliar, // Campo 30
              rendaTotal: linha.rendaTotal,       // Campo 33
              beneficio: {
                possui: linha.possuiBeneficio,    // Campo 31
                valor: linha.valorBeneficio       // Campo 32
              },
              situacaoSocial: linha.situacaoSocial, // Campo 34
              encaminhamento: linha.encaminhamento  // Campo 35
            },
            moradia: {
                tipo: linha.tipoCasa,             // Campo 77
                aluguel: linha.valorAluguel,      // Campo 78
                comodos: linha.qtdComodos,        // Campo 29
                banheiros: linha.banheiros,       // Campo 79
                saneamento: linha.saneamento      // Campo 80
            },

            // 5. ESCOLARIDADE
            escolaridade: {
              nivel: linha.nivelEscolar,          // Campo 41
              escola: linha.nomeEscola,           // Campo 41/42
              tipoEscola: linha.tipoEscola,       // Campo 45
              anoConclusao: linha.anoConclusao,   // Campo 43
              ocupacaoAtual: linha.ocupacaoAtual  // Campo 44
            },

            // 6. SAÚDE
            saude: {
              deficiencia: linha.deficiencia,     // Campo 50
              alergia: linha.alergia,             // Campo 50/51
              problemasSaude: linha.probSaude,    // Campo 51
              tratamento: linha.tratamento,       // Campo 52
              vacinacaoEmDia: linha.vacinacao,    // Campo 52
              ubsReferencia: linha.ubs            // Campo 52
            },

            // 7. CURSO ATUAL & HISTÓRICO
            curso: {
              atualPrincipal: linha.cursoPrincipal, // Campo 69
              atualSecundario: linha.cursoSecundario, // Campo 69
              periodo: linha.periodoCurso,        // Campo 70
              objetivos: linha.objetivos,         // Campo 72
              historicoCedesp: {
                jaFez: linha.jaFezCedesp,         // Campo 46
                qual: linha.cursoAntigo,          // Campo 47
                ano: linha.anoCursoAntigo         // Campo 48
              }
            },

            // 8. ADMINISTRATIVO
            admin: {
              permitePasseio: linha.permitePasseio, // Campo 22
              direitoImagem: linha.direitoImagem,   // Campo 23
              observacao: linha.observacao,         // Campo 36
              status: "ATIVO", // Padrão
              desligamento: { // Campos 53 a 64
                 motivo: linha.motivoDesligamento, 
                 data: null
              },
              criadoEm: admin.firestore.FieldValue.serverTimestamp()
            }
          };

          // Salva na coleção 'alunos'
          // Usamos .add() para o Firebase gerar um ID único automático
          await db.collection("alunos").add(novoAluno);
          
          console.log(`✅ [SUCESSO] ${novoAluno.dadosPessoais.cpf}`); // Log pelo CPF pra não ficar gigante
          salvos++;
        } catch (error) {
          console.error(`❌ [ERRO] Falha na linha do CPF ${linha.cpf}:`, error.message);
          erros++;
        }
      }

      console.log("\n========================================");
      console.log(`RELATÓRIO FINAL:`);
      console.log(`✅ Salvos: ${salvos}`);
      console.log(`❌ Erros: ${erros}`);
      console.log("========================================");
    });
}

importar();