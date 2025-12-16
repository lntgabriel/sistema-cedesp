import React from 'react';
import { Page, Text, View, Document, StyleSheet, Image } from '@react-pdf/renderer';

// --- IMPORTS DAS IMAGENS ---
import logoCedesp from '../assets/logo.png'; 
import brasaoSp from '../assets/brasao_sp.png'; 

// --- ESTILOS PROFISSIONAIS PARA O PDF ---
const styles = StyleSheet.create({
  page: {
    paddingTop: 30,
    paddingBottom: 60, // Aumentado para garantir espaço para o footer e assinaturas
    paddingHorizontal: 35,
    fontFamily: 'Helvetica',
    fontSize: 9,
    color: '#374151',
    backgroundColor: '#fff',
  },
  body: {
    flexGrow: 1, // Faz o corpo principal crescer e ocupar o espaço
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    borderBottomWidth: 2,
    borderBottomColor: '#b26590',
    paddingBottom: 10,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 15 },
  logoPrefeitura: { width: 80, height: 50, objectFit: 'contain' },
  logoCedesp: { width: 70, height: 45, objectFit: 'contain' },
  headerTextContainer: { alignItems: 'flex-end' },
  headerTitle: { fontSize: 14, fontFamily: 'Helvetica-Bold', color: '#b26590', textTransform: 'uppercase' },
  headerSubTitle: { fontSize: 8, color: '#6B7280', marginTop: 2 },
  section: { marginBottom: 10 },
  sectionTitle: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    backgroundColor: '#F3F4F6',
    paddingVertical: 4,
    paddingHorizontal: 6,
    color: '#b26590',
    textTransform: 'uppercase',
    marginBottom: 6,
    borderRadius: 3,
  },
  mainInfoContainer: {
    flexDirection: 'row',
    gap: 15,
    marginBottom: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  studentPhoto: {
    width: 80,
    height: 100,
    objectFit: 'cover',
    borderRadius: 4,
    backgroundColor: '#E5E7EB',
    border: '1px solid #D1D5DB',
  },
  studentDetails: { flex: 1, justifyContent: 'center' },
  studentName: { fontSize: 18, fontFamily: 'Helvetica-Bold', color: '#111827', marginBottom: 8, textTransform: 'uppercase' },
  twoColumnContainer: { flexDirection: 'row', gap: 20 },
  column: { flex: 1, },
  field: {
    marginBottom: 5,
    borderBottomWidth: 0.5,
    borderBottomColor: '#E5E7EB',
    paddingBottom: 2,
  },
  label: {
    fontSize: 6.5,
    fontFamily: 'Helvetica-Bold',
    color: '#9CA3AF',
    textTransform: 'uppercase',
  },
  value: { fontSize: 9, color: '#1F2937', fontFamily: 'Helvetica' },
  // ====== ESTILOS DA ASSINATURA RESTAURADOS ======
  signatureContainer: {
    marginTop: 'auto', // Força para o final
    paddingTop: 10,     // Espaçamento original
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  signatureBox: {
    width: '30%',
    alignItems: 'center',
  },
  signatureLine: {
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: '#000',
    marginBottom: 5,
  },
  signatureLabel: {
    fontSize: 7,
    textAlign: 'center',
    fontFamily: 'Helvetica-Bold',
    color: '#374151',
  },
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 35,
    right: 35,
    textAlign: 'center',
    fontSize: 7,
    color: '#D1D5DB',
  }
});

// COMPONENTES AUXILIARES
const Field = ({ label, value }) => (
  <View style={styles.field} wrap={false}>
    <Text style={styles.label}>{label}</Text>
    <Text style={styles.value}>{value || '-'}</Text>
  </View>
);

const SignatureItem = ({ title }) => (
    <View style={styles.signatureBox}>
        <View style={styles.signatureLine} />
        <Text style={styles.signatureLabel}>{title}</Text>
    </View>
);

export const FichaMatriculaPDF = ({ aluno }) => {
  if (!aluno) return <Document><Page><Text>Carregando dados do aluno...</Text></Page></Document>;

  return (
    <Document title={`Ficha-${aluno.nomeCompleto}`}>
      <Page size="A4" style={styles.page}>
        
        {/* Adicionado um View principal para controlar o flex */}
        <View style={styles.body}>

            {/* CABEÇALHO */}
            <View style={styles.header} fixed>
                <View style={styles.headerLeft}><Image style={styles.logoPrefeitura} src={brasaoSp} /><Image style={styles.logoCedesp} src={logoCedesp} /></View>
                <View style={styles.headerTextContainer}>
                    <Text style={styles.headerTitle}>Ficha Cadastral 2026</Text>
                    <Text style={styles.headerSubTitle}>CEDESP / SMADS / PREFEITURA SP</Text>
                    <Text style={{ fontSize: 9, color: '#e67a41', fontWeight: 'bold', marginTop: 2 }}>
                    Nº {aluno.numeroMatricula || 'PROVISÓRIO'}
                    </Text>
                </View>
            </View>

            {/* FOTO E DADOS PRINCIPAIS */}
            <View style={styles.mainInfoContainer}>
                {aluno.fotoUrl || aluno.fotoPerfil ? (
                    <Image style={styles.studentPhoto} src={aluno.fotoUrl || aluno.fotoPerfil} />
                ) : (
                    <View style={[styles.studentPhoto, { alignItems:'center', justifyContent:'center' }]}><Text style={{fontSize:8, color:'#999'}}>FOTO 3x4</Text></View>
                )}
                <View style={styles.studentDetails}>
                    <Text style={styles.studentName}>{aluno.nomeCompleto}</Text>
                    <View style={{flexDirection:'row', gap: 15}}>
                        <Field label="CPF" value={aluno.cpf} />
                        <Field label="RG" value={aluno.rg} />
                        <Field label="Status" value={(aluno.status || 'ANÁLISE').toUpperCase()} />
                    </View>
                </View>
            </View>

            {/* SEÇÕES DE CONTEÚDO */}
            <View style={styles.twoColumnContainer}>
                {/* COLUNA ESQUERDA */}
                <View style={styles.column}>
                    <View style={styles.section}><Text style={styles.sectionTitle}>1. DADOS PESSOAIS</Text><Field label="Data de Nascimento" value={aluno.dataNascimento} /><Field label="Sexo" value={aluno.sexo} /><Field label="Raça/Cor" value={aluno.racaCor} /><Field label="Estado Civil" value={aluno.estadoCivil} /><Field label="Naturalidade (Cidade)" value={aluno.naturalidade} /><Field label="Estado Nascimento" value={aluno.estadoNascimento} /><Field label="Nacionalidade" value={aluno.nacionalidade} /><Field label="Órgão Emissor do RG" value={aluno.orgaoExpeditor} /><Field label="UF do RG" value={aluno.ufRg} /><Field label="Tem Filhos?" value={`${aluno.temFilhos || 'Não'} (${aluno.quantosFilhos || 0})`} /></View>
                    <View style={styles.section}><Text style={styles.sectionTitle}>3. ENDEREÇO E CONTATO</Text><Field label="Endereço" value={`${aluno.logradouro}, ${aluno.numero} ${aluno.complemento||''}`} /><Field label="Bairro" value={aluno.bairro} /><Field label="Cidade" value={aluno.cidade} /><Field label="CEP" value={aluno.cep} /><Field label="Ponto de Referência" value={aluno.pontoReferencia} /><Field label="WhatsApp / Celular" value={aluno.celular} /><Field label="Telefone Fixo" value={aluno.telefone} /><Field label="Email Pessoal" value={aluno.email} /><Field label="Telefone de Recado" value={aluno.celularRecado} /><Field label="Falar com" value={aluno.recadoCom} /></View>
                    <View style={styles.section}><Text style={styles.sectionTitle}>5. SAÚDE E UNIFORME</Text><Field label="Possui Deficiência?" value={aluno.qualDeficiencia || 'Não'} /><Field label="Alergia a algo?" value={aluno.alergia || 'Não'} /><Field label="Problema Crônico de Saúde?" value={aluno.problemaSaude || 'Não'} /><Field label="Faz Tratamento / Usa Remédio?" value={aluno.tratamentoMedico || 'Não'} /><Field label="Vacinas em dia?" value={aluno.vacinacaoEmDia} /><Field label="UBS de Referência" value={aluno.ubsReferencia} /><View style={{flexDirection: 'row', gap: 10, marginTop: 4}}><Field label="Camiseta" value={aluno.tamanhoCamiseta} /><Field label="Jaleco" value={aluno.tamanhoJaleco} /><Field label="Calçado" value={aluno.tamanhoCalcado} /><Field label="Luva" value={aluno.tamanhoLuva} /></View></View>
                </View>
                {/* COLUNA DIREITA */}
                <View style={styles.column}>
                    <View style={styles.section}><Text style={styles.sectionTitle}>2. FILIAÇÃO E RESPONSÁVEIS</Text><Field label="Nome da Mãe" value={aluno.nomeMae} /><Field label="Nome do Pai" value={aluno.nomePai} />{aluno.responsavelEducando && (<><Field label="Responsável Legal (Se menor)" value={aluno.responsavelEducando} /><Field label="Grau de Parentesco" value={aluno.grauParentesco} /><Field label="CPF do Responsável" value={aluno.cpfResponsavel} /></>)}</View>
                    <View style={styles.section}><Text style={styles.sectionTitle}>4. DADOS SOCIOECONÔMICOS</Text><Field label="Ocupação do Resp. Financeiro" value={aluno.ocupacaoResponsavel} /><Field label="Renda Familiar Total" value={aluno.rendaFamiliarTotal ? `R$ ${aluno.rendaFamiliarTotal}` : '-'} /><Field label="Nº do NIS (se houver)" value={aluno.nis} /><Field label="Recebe Benefício do Governo?" value={aluno.nomeBeneficio || 'Não'} /></View>
                    <View style={styles.section}><Text style={styles.sectionTitle}>6. CURSO E ESCOLARIDADE</Text><Field label="1ª Opção de Curso" value={aluno.cursoPrincipal} /><Field label="2ª Opção de Curso" value={aluno.cursoSecundario} /><Field label="Turno Preferencial" value={aluno.periodoCurso} /><Field label="Nível de Escolaridade" value={aluno.escolaridadeNivel} /><Field label="Escola Anterior/Atual" value={aluno.nomeEscola} /><Field label="Observações Adicionais" value={aluno.observacao} /></View>
                </View>
            </View>

            {/* AUTORIZAÇÕES (BOX PEQUENO) */}
            <View style={{marginTop: 10, padding: 8, borderWidth: 1, borderColor: '#eee', borderRadius: 4, backgroundColor: '#FAFAFA'}}>
                <Text style={{fontSize: 7.5, color: '#4B5563', fontFamily: 'Helvetica-Bold'}}>AUTORIZAÇÕES LEGAIS</Text>
                <Text style={{fontSize: 7, color: '#555', marginTop: 4}}>
                    DIREITO DE USO DE IMAGEM: {aluno.direitoImagem ? ' [ X ] SIM' : ' [   ] NÃO'}   |   PERMISSÃO PARA PASSEIOS EXTERNOS: {aluno.permissaoPasseio ? ' [ X ] SIM' : ' [   ] NÃO'}
                </Text>
            </View>

        </View>

        {/* ====== ASSINATURAS RESTAURADAS E NO LUGAR CERTO ====== */}
        <View style={styles.signatureContainer} wrap={false}>
            <SignatureItem title="ALUNO(A)" />
            <SignatureItem title="RESPONSÁVEL LEGAL" />
            <SignatureItem title="SECRETARIA / DIREÇÃO" />
        </View>

        <Text style={styles.footer} fixed>
          Documento gerado pelo Sistema de Matrículas em {new Date().toLocaleDateString()} às {new Date().toLocaleTimeString()}
        </Text>
      </Page>
    </Document>
  );
}