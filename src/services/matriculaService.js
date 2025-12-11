import { db } from "src/services/firebaseConnection";
import { doc, runTransaction, serverTimestamp } from "firebase/firestore";

/**
 * Função CRÍTICA para aprovar uma matrícula.
 * Usa transação para garantir que não haja conflito de vagas.
 * * @param {string} matriculaId - O ID do documento na coleção 'matriculas'
 * @param {string} cursoId - O ID do documento na coleção 'cursos' (para descontar vaga)
 */
export async function confirmarMatricula(matriculaId, cursoId) {
  try {
    await runTransaction(db, async (transaction) => {
      
      // 1. Referências aos documentos
      const matriculaRef = doc(db, "matriculas", matriculaId);
      const cursoRef = doc(db, "cursos", cursoId);

      // 2. Leitura (tem que ser feita ANTES de qualquer escrita na transação)
      const cursoDoc = await transaction.get(cursoRef);
      const matriculaDoc = await transaction.get(matriculaRef);

      if (!cursoDoc.exists()) {
        throw "Curso não encontrado!";
      }
      if (!matriculaDoc.exists()) {
        throw "Matrícula não encontrada!";
      }

      const vagasAtuais = cursoDoc.data().vagasDisponiveis;
      const statusAtual = matriculaDoc.data().status;

      // 3. Validações de Segurança
      if (statusAtual === "APROVADO") {
        throw "Esta matrícula já foi aprovada anteriormente!";
      }

      if (vagasAtuais <= 0) {
        throw "ERRO CRÍTICO: Não há mais vagas disponíveis para este curso!";
      }

      // 4. Escrita (Aprovar e Descontar Vaga)
      // Atualiza a matrícula
      transaction.update(matriculaRef, {
        status: "APROVADO",
        dataAprovacao: serverTimestamp(),
        aprovadoPor: "Sistema Admin" // Aqui poderia entrar o ID do usuário logado
      });

      // Desconta a vaga do curso
      transaction.update(cursoRef, {
        vagasDisponiveis: vagasAtuais - 1
      });
    });

    console.log("✅ Matrícula confirmada com sucesso! Vaga descontada.");
    return { success: true };

  } catch (error) {
    console.error("❌ Falha na transação:", error);
    return { success: false, message: error };
  }
}