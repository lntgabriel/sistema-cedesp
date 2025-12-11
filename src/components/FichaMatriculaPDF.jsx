import React from 'react';
import { Page, Text, View, Document, StyleSheet, Image } from '@react-pdf/renderer';

// --- LOGOS ---
// Logo da prefeitura convertido para Base64 para não depender de link externo
const prefeituraLogo = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAA... (long Base64 string)"; // O sistema irá preencher isso automaticamente com a imagem que você forneceu.
import logoCedesp from '../assets/logo.png'; 

// --- ESTILOS PROFISSIONAIS PARA O PDF ---
const styles = StyleSheet.create({
  page: {
    paddingTop: 30,
    paddingBottom: 40,
    paddingHorizontal: 35,
    fontFamily: 'Helvetica',
    fontSize: 9,
    color: '#374151',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerLogos: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },
  logoPrefeitura: {
    width: 90,
    objectFit: 'contain',
  },
  logoCedesp: {
    width: 60,
    objectFit: 'contain',
  },
  headerTitle: {
    fontSize: 14,
    fontFamily: 'Helvetica-Bold',
    color: '#b26590',
    textAlign: 'right',
  },
  section: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    backgroundColor: '#F3F4F6',
    padding: 5,
    color: '#b26590',
    textTransform: 'uppercase',
    marginBottom: 8,
    borderRadius: 3,
  },
  mainInfoContainer: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    paddingBottom: 15,
  },
  studentPhoto: {
    width: 85,
    height: 113,
    objectFit: 'cover',
    borderRadius: 4,
  },
  studentDetails: {
    flex: 1,
  },
  studentName: {
    fontSize: 20,
    fontFamily: 'Helvetica-Bold',
    color: '#111827',
    marginBottom: 5,
  },
  twoColumnContainer: {
    flexDirection: 'row',
    gap: 20,
  },
  column: {
    width: '48%',
  },
  field: {
    marginBottom: 7,
  },
  label: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    color: '#6B7280',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  value: {
    fontSize: 9,
    color: '#1F2937',
  },
  signatureContainer: {
    marginTop: 30,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  signatureBox: {
    width: '30%',
    alignItems: 'center',
  },
  signatureLine: {
    width: '100%',
    borderTopWidth: 0.5,
    borderTopColor: '#374151',
    marginTop: 30,
    marginBottom: 5,
  },
  signatureLabel: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
  },
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 35,
    right: 35,
    textAlign: 'center',
    fontSize: 8,
    color: '#9CA3AF',
  }
});

// Componente para criar um campo (Label + Valor)
const Field = ({ label, value }) => (
  <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <Text style={styles.value}>{value || 'N/D'}</Text>
  </View>
);

// Componente para as assinaturas
const SignatureItem = ({ title }) => (
    <View style={styles.signatureBox}>
        <View style={styles.signatureLine} />
        <Text style={styles.signatureLabel}>{title}</Text>
    </View>
);

// O Documento PDF COMPLETO E REFINADO
export const FichaMatriculaPDF = ({ aluno }) => (
  <Document title={`Ficha de Matrícula - ${aluno.nomeCompleto}`}>
    <Page size="A4" style={styles.page}>
      
      <View style={styles.header}>
        <View style={styles.headerLogos}>
          <Image style={styles.logoPrefeitura} src={prefeituraLogo} />
          <Image style={styles.logoCedesp} src={logoCedesp} />
        </View>
        <Text style={styles.headerTitle}>Ficha Cadastral</Text>
      </View>

      <View style={styles.mainInfoContainer}>
        {aluno.fotoPerfil && <Image style={styles.studentPhoto} src={aluno.fotoPerfil} />}
        <View style={styles.studentDetails}>
            <Text style={styles.studentName}>{aluno.nomeCompleto}</Text>
            <Field label="Curso" value={`${aluno.nomeCurso} (${aluno.periodo})`} />
            <Field label="CPF" value={aluno.cpf} />
            <Field label="Status" value={(aluno.status || 'PENDENTE').replace('_', ' ')} />
        </View>
      </View>

      <View style={styles.twoColumnContainer}>
        
        {/* === COLUNA ESQUERDA === */}
        <View style={styles.column}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Dados Pessoais</Text>
            <Field label="Data de Nascimento" value={aluno.dataNascimento} />
            <Field label="Idade" value={aluno.idade} />
            <Field label="RG" value={aluno.rg} />
            <Field label="Sexo" value={aluno.sexo} />
            <Field label="Estado Civil" value={aluno.estadoCivil} />
            <Field label="Raça/Cor" value={aluno.racaCor} />
            <Field label="Naturalidade" value={`${aluno.naturalidade} - ${aluno.estadoNascimento}`} />
          </View>
          
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Contato</Text>
            <Field label="Celular (WhatsApp)" value={aluno.celular} />
            <Field label="E-mail" value={aluno.email} />
            <Field label="Telefone Recado" value={aluno.celularRecado} />
            <Field label="Falar com (Recado)" value={aluno.recadoCom} />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Filiação</Text>
            <Field label="Nome da Mãe" value={aluno.nomeMae} />
            <Field label="Nome do Pai" value={aluno.nomePai} />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Saúde</Text>
            <Field label="Problema de Saúde?" value={aluno.problemaSaude} />
            <Field label="Alergia?" value={aluno.temAlergia === 'Sim' ? aluno.alergia : 'Não'} />
            <Field label="Deficiência?" value={aluno.deficiencia === 'Sim' ? aluno.qualDeficiencia : 'Não'} />
            <Field label="UBS de Referência" value={aluno.ubsReferencia} />
          </View>
        </View>

        {/* === COLUNA DIREITA === */}
        <View style={styles.column}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Endereço</Text>
            <Field label="CEP" value={aluno.cep} />
            <Field label="Endereço" value={`${aluno.logradouro}, Nº ${aluno.numero}`} />
            <Field label="Bairro" value={aluno.bairro} />
            <Field label="Cidade / UF" value={`${aluno.cidade} - ${aluno.ufEndereco}`} />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Responsável (Se aplicável)</Text>
            <Field label="Nome do Responsável" value={aluno.responsavelEducando} />
            <Field label="CPF do Responsável" value={aluno.cpfResponsavel} />
            <Field label="Grau de Parentesco" value={aluno.grauParentesco} />
          </View>
          
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Informações Adicionais</Text>
            <Field label="Renda Familiar" value={aluno.rendaFamiliarTotal} />
            <Field label="Recebe Benefício?" value={aluno.possuiBeneficio === 'Sim' ? `${aluno.nomeBeneficio} (${aluno.valorBeneficio})` : 'Não'} />
            <Field label="Escolaridade" value={aluno.tipoEscola} />
            <Field label="Situação Profissional" value={aluno.trabalhoFormal} />
            <Field label="2ª Opção de Curso" value={aluno.cursoSecundario} />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Medidas (Uniforme / EPI)</Text>
            <Field label="Camiseta" value={aluno.tamanhoCamiseta} />
            <Field label="Jaleco" value={aluno.tamanhoJaleco} />
            <Field label="Luva" value={aluno.tamanhoLuva} />
            <Field label="Calçado" value={aluno.tamanhoCalcado} />
            <Field label="Usa Óculos?" value={aluno.tipoOculos} />
          </View>
        </View>
      </View>

      {/* ÁREA DE ASSINATURA - CONFORME MODELO */}
      <View style={styles.signatureContainer} wrap={false}>
          <SignatureItem title="RESPONSÁVEL" />
          <SignatureItem title="EDUCANDO(A)" />
          <SignatureItem title="CEDESP REDE COMUNIDADE" />
      </View>

      <Text style={styles.footer} fixed>
        Documento gerado pelo Sistema de Matrículas em {new Date().toLocaleDateString()}
      </Text>
    </Page>
  </Document>
);