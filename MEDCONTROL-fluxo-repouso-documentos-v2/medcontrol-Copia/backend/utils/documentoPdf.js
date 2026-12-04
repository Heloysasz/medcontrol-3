// Gera o PDF de atestado/receita (pdfkit, fonte Helvetica embutida: acentos do português funcionam).
// Aviso: é um RASCUNHO de demonstração, sem assinatura digital qualificada.
const PDFDocument = require('pdfkit');

const TIPOS_DOCUMENTO = {
  atestado: { titulo: 'ATESTADO MÉDICO', rotuloTexto: 'Atestado' },
  receita: { titulo: 'RECEITA MÉDICA', rotuloTexto: 'Prescrição' },
};

function dataPtBr(data, fuso) {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: fuso, dateStyle: 'long' }).format(data);
}

function nascimentoPtBr(nascimento) {
  const iso = nascimento instanceof Date ? nascimento.toISOString() : String(nascimento);
  return iso.slice(0, 10).split('-').reverse().join('/');
}

// Devolve um stream (PDFDocument) pronto para .pipe(res)
function gerarDocumentoPdf({ tipo, conteudo, paciente, medico, unidade, fuso, agora = new Date() }) {
  const def = TIPOS_DOCUMENTO[tipo];
  const doc = new PDFDocument({ size: 'A4', margins: { top: 56, bottom: 56, left: 64, right: 64 }, info: { Title: `${def.titulo} - MedControl`, Author: medico.nome } });
  const largura = doc.page.width - doc.page.margins.left - doc.page.margins.right;

  doc.font('Helvetica-Bold').fontSize(14).fillColor('#102d52').text(unidade, { align: 'center' });
  doc.font('Helvetica').fontSize(9).fillColor('#6b7a99').text('MedControl · demonstração acadêmica', { align: 'center' });
  doc.moveDown(0.6);
  const y = doc.y;
  doc.rect(doc.page.margins.left, y, largura, 24).lineWidth(1).strokeColor('#a33').stroke();
  doc.font('Helvetica-Bold').fontSize(9).fillColor('#a33')
    .text('RASCUNHO — SEM ASSINATURA DIGITAL QUALIFICADA — NÃO É DOCUMENTO OFICIAL', doc.page.margins.left, y + 8, { width: largura, align: 'center' });

  doc.moveDown(2.2).font('Helvetica-Bold').fontSize(20).fillColor('#000').text(def.titulo, doc.page.margins.left, doc.y, { width: largura, align: 'center' });
  doc.moveDown(1.5).font('Helvetica').fontSize(12);

  const linhaPaciente = [`Paciente: ${paciente.paciente_nome}`, paciente.nascimento ? `Nascimento: ${nascimentoPtBr(paciente.nascimento)}` : null, paciente.documento ? `Documento: ${paciente.documento}` : null].filter(Boolean);
  doc.font('Helvetica-Bold').text(linhaPaciente.join('   ·   '), { width: largura });
  doc.moveDown(1).font('Helvetica-Bold').fontSize(11).fillColor('#44557a').text(def.rotuloTexto.toUpperCase());
  doc.moveDown(0.3).font('Helvetica').fontSize(12).fillColor('#000').text(conteudo, { width: largura, lineGap: 4 });

  doc.moveDown(1.5).fontSize(11).text(`${dataPtBr(agora, fuso)}.`);

  // Assinatura sempre no fim do conteúdo, com espaço para assinar à mão
  if (doc.y > doc.page.height - 190) doc.addPage();
  const ySig = Math.max(doc.y + 70, doc.page.height - 190);
  const xSig = doc.page.margins.left + (largura - 280) / 2;
  doc.moveTo(xSig, ySig).lineTo(xSig + 280, ySig).lineWidth(0.8).strokeColor('#333').stroke();
  doc.font('Helvetica-Bold').fontSize(11).fillColor('#000').text(medico.nome, doc.page.margins.left, ySig + 6, { width: largura, align: 'center' });
  doc.font('Helvetica').fontSize(10).text(`CRM ${medico.crm}${medico.especialidade ? ' · ' + medico.especialidade : ''}`, { width: largura, align: 'center' });
  doc.fontSize(8).fillColor('#6b7a99').text('A assinatura manuscrita ou digital válida deve ser feita pelo profissional em sistema apropriado.', { width: largura, align: 'center' });

  doc.end();
  return doc;
}

module.exports = { gerarDocumentoPdf, TIPOS_DOCUMENTO };
