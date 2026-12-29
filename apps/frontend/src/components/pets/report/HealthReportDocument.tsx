// Modelo do histórico de saúde em PDF. É desenhado com @react-pdf/renderer (não é HTML da
// tela) e só deve ser importado sob demanda: ver lib/report/buildHealthReport.
import type { ReactNode } from "react";
import { Document, Font, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type {
  Consultation,
  PetExam,
  PetHealthReport,
  PetVaccine,
  VeterinarianRef,
} from "shared-types";
import {
  EXAM_STATUS,
  formatWeight,
  formatWeightChange,
  isMedicationActive,
  SEVERITY,
  vaccineDue,
  weightChange,
} from "@/lib/clinical";
import { formatAddress, formatAge, formatDate, formatDateTime } from "@/lib/format";
import { formatPhone } from "@/lib/masks";
import { microchipRenewalDate, neuteredLabel, sexLabel, speciesAndBreed } from "@/lib/pets";
import { pdfText } from "@/lib/report/pdfText";

// A hifenização padrão é do inglês e parte palavras em português no lugar errado. Só quebra
// o que é comprido demais para caber em uma linha.
Font.registerHyphenationCallback((word) =>
  word.length > 30 ? (word.match(/.{1,30}/g) ?? [word]) : [word]
);

const ORANGE = "#FF914D";
const TEXT = "#2F2F2F";
const MUTED = "#6B7280";
const LINE = "#E5E7EB";

const styles = StyleSheet.create({
  page: {
    paddingTop: 62,
    paddingBottom: 46,
    paddingHorizontal: 36,
    fontFamily: "Helvetica",
    fontSize: 9,
    color: TEXT,
  },
  header: {
    position: "absolute",
    top: 20,
    left: 36,
    right: 36,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1.5,
    borderBottomColor: ORANGE,
    paddingBottom: 6,
  },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 36,
    right: 36,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 0.5,
    borderTopColor: LINE,
    paddingTop: 5,
    fontSize: 7.5,
    color: MUTED,
  },
  brand: { flexDirection: "row", alignItems: "center", gap: 6 },
  logo: { height: 22, maxWidth: 66, objectFit: "contain" },
  contact: { fontSize: 7, color: MUTED },
  bold: { fontFamily: "Helvetica-Bold" },
  muted: { color: MUTED },
  identity: { flexDirection: "row", gap: 14 },
  photo: { width: 110, height: 110, borderRadius: 6, objectFit: "cover" },
  photoEmpty: {
    width: 110,
    height: 110,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: LINE,
    justifyContent: "center",
    alignItems: "center",
  },
  petName: { fontSize: 20, fontFamily: "Helvetica-Bold" },
  fields: { flexDirection: "row", flexWrap: "wrap", marginTop: 2 },
  field: { paddingRight: 8, marginBottom: 4 },
  fieldLabel: { fontSize: 7.5, color: MUTED },
  alert: {
    marginTop: 12,
    padding: 10,
    borderRadius: 6,
    backgroundColor: "#FFF4EC",
    borderLeftWidth: 3,
    borderLeftColor: ORANGE,
    gap: 3,
  },
  sectionTitle: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    marginTop: 16,
    marginBottom: 6,
    paddingBottom: 3,
    borderBottomWidth: 0.5,
    borderBottomColor: ORANGE,
  },
  item: { paddingVertical: 5, borderBottomWidth: 0.5, borderBottomColor: LINE, gap: 2 },
  itemHead: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  row: { flexDirection: "row", gap: 6 },
  cell: { paddingRight: 4 },
  warning: { color: "#B45309", fontFamily: "Helvetica-Bold" },
  note: { marginTop: 16, fontSize: 7.5, color: MUTED },
});

interface Props {
  // Textos já tratados por pdfTextDeep.
  data: PetHealthReport;
  photo: string | null; // data URL em JPEG
  logo: string | null; // data URL em PNG
  annexNumbers: Map<string, number>; // id do arquivo -> número do anexo
}

export function HealthReportDocument({ data, photo, logo, annexNumbers }: Props) {
  const { pet, owner, clinic } = data;
  const activeAllergies = data.allergies.filter((a) => a.active);
  const activeConditions = data.conditions.filter((c) => c.active);
  const currentMedications = data.medications.filter(isMedicationActive);
  const renewal = microchipRenewalDate(pet);
  const clinicContact = [clinic.phone ? formatPhone(clinic.phone) : null, formatAddress(clinic.address)]
    .filter(Boolean)
    .join(" · ");

  return (
    <Document title={`Histórico de saúde - ${pet.name}`} author={clinic.name} language="pt-BR">
      <Page size="A4" style={styles.page}>
        <View style={styles.header} fixed>
          <View style={styles.brand}>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- imagem do PDF, não do HTML */}
            {logo && <Image src={logo} style={styles.logo} />}
            <View>
              <Text style={styles.bold}>{clinic.name}</Text>
              {clinicContact ? <Text style={styles.contact}>{clinicContact}</Text> : null}
            </View>
          </View>
          <Text style={styles.muted}>Histórico de saúde · {pet.name}</Text>
        </View>
        <View style={styles.footer} fixed>
          <Text>
            Tutor: {owner.name} · Emitido em {formatDateTime(data.generatedAt)}
          </Text>
          <Text render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
        </View>

        <View style={styles.identity}>
          {photo ? (
            // eslint-disable-next-line jsx-a11y/alt-text -- imagem do PDF, não do HTML
            <Image src={photo} style={styles.photo} />
          ) : (
            <View style={styles.photoEmpty}>
              <Text style={styles.muted}>Sem foto</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.petName}>{pet.name}</Text>
            <Text style={styles.muted}>
              {speciesAndBreed(pet)}
              {pet.active ? "" : " · cadastro inativo"}
            </Text>
            <Fields
              items={[
                ["Sexo", sexLabel(pet.sex) ?? "Não informado"],
                [
                  "Nascimento",
                  pet.birthDate &&
                    `${formatDate(pet.birthDate)}${pet.approximateBirthDate ? " (aproximado)" : ""} · ${formatAge(pet.birthDate, pet.approximateBirthDate)}`,
                ],
                ["Pelagem/cor", pet.color],
                [
                  "Castração",
                  neuteredLabel(pet) &&
                    `${neuteredLabel(pet)}${pet.neuteredDate ? ` em ${formatDate(pet.neuteredDate)}` : ""}`,
                ],
                [
                  "Peso mais recente",
                  data.weights[0] &&
                    `${formatWeight(data.weights[0].weightKg)} em ${formatDate(data.weights[0].measuredOn)}`,
                ],
                ["Código do pet", pet.publicCode],
              ]}
            />
          </View>
        </View>

        <View style={styles.alert} wrap={false}>
          <Text style={[styles.bold, { fontSize: 10.5 }]}>Atenção antes de medicar ou tratar</Text>
          <Line
            label="Alergias"
            value={
              activeAllergies
                .map((a) => (a.severity ? `${a.description} (${SEVERITY[a.severity].label.toLowerCase()})` : a.description))
                .join("; ") || "nenhuma registrada"
            }
          />
          <Line
            label="Condições ativas"
            value={activeConditions.map((c) => c.description).join("; ") || "nenhuma registrada"}
          />
          <Line
            label="Medicamentos em uso"
            value={
              currentMedications
                .map((m) => {
                  const use = [m.dosage, m.frequency].filter(Boolean).join(", ");
                  return use ? `${m.medication.name} (${use})` : m.medication.name;
                })
                .join("; ") || "nenhum registrado"
            }
          />
          {pet.notes && <Line label="Observações do cadastro" value={pet.notes} />}
        </View>

        {pet.microchip && (
          <Section title="Microchip">
            <Fields
              columns={3}
              items={[
                ["Número", pet.microchip],
                ["Implantado em", pet.microchipImplantDate && formatDate(pet.microchipImplantDate)],
                ["Local do implante", pet.microchipLocation],
                ["Fabricante/marca", pet.microchipBrand],
                ["Nova implantação prevista", renewal && formatDate(renewal)],
              ]}
            />
          </Section>
        )}

        <Section title="Tutor">
          <Fields
            columns={3}
            items={[
              ["Nome", owner.name],
              ["Telefone", owner.phone && formatPhone(owner.phone)],
              ["E-mail", owner.email],
            ]}
          />
          <Fields columns={1} items={[["Endereço", formatAddress(owner.address)]]} />
        </Section>

        <Section title="Vacinas" empty={data.vaccines.length === 0}>
          <VaccineRow
            header
            cells={["Vacina", "Aplicada em", "Próxima dose", "Lote / fabricante", "Responsável"]}
          />
          {data.vaccines.map((vaccine) => (
            <Vaccine key={vaccine.id} vaccine={vaccine} all={data.vaccines} />
          ))}
        </Section>

        <Section title="Alergias e sensibilidades" empty={data.allergies.length === 0}>
          {data.allergies.map((allergy) => (
            <View key={allergy.id} style={styles.item} wrap={false}>
              <Text>
                <Text style={styles.bold}>{allergy.description}</Text>
                {allergy.severity ? ` · gravidade ${SEVERITY[allergy.severity].label.toLowerCase()}` : ""}
                {allergy.active ? " · ativa" : " · inativa"}
              </Text>
              {allergy.notes && <Text>{allergy.notes}</Text>}
            </View>
          ))}
        </Section>

        <Section title="Doenças e condições clínicas" empty={data.conditions.length === 0}>
          {data.conditions.map((condition) => (
            <View key={condition.id} style={styles.item} wrap={false}>
              <Text>
                <Text style={styles.bold}>{condition.description}</Text>
                {condition.diagnosedOn ? ` · diagnóstico em ${formatDate(condition.diagnosedOn)}` : ""}
                {condition.active ? " · ativa" : " · resolvida"}
              </Text>
              {condition.notes && <Text>{condition.notes}</Text>}
            </View>
          ))}
        </Section>

        <Section title="Medicamentos e tratamentos" empty={data.medications.length === 0}>
          {data.medications.map((medication) => (
            <View key={medication.id} style={styles.item} wrap={false}>
              <View style={styles.itemHead}>
                <Text style={styles.bold}>{medication.medication.name}</Text>
                <Text style={styles.muted}>{isMedicationActive(medication) ? "Em uso" : "Encerrado"}</Text>
              </View>
              <Inline
                items={[
                  ["Princípio ativo", medication.activeIngredient],
                  ["Dose", medication.dosage],
                  ["Frequência", medication.frequency],
                  ["Via", medication.route],
                ]}
              />
              <Inline
                items={[
                  ["Início", medication.startedOn && formatDate(medication.startedOn)],
                  ["Término", medication.endedOn ? formatDate(medication.endedOn) : "uso contínuo"],
                  ["Prescrito por", medication.veterinarian && vetName(medication.veterinarian)],
                ]}
              />
              {medication.instructions && <Line label="Orientações" value={medication.instructions} />}
            </View>
          ))}
        </Section>

        <Section title="Consultas" empty={data.consultations.length === 0}>
          {data.consultations.map((consultation) => (
            <ConsultationItem key={consultation.id} consultation={consultation} />
          ))}
        </Section>

        <Section title="Exames" empty={data.exams.length === 0}>
          {data.exams.map((exam) => (
            <ExamItem key={exam.id} exam={exam} annexNumbers={annexNumbers} />
          ))}
        </Section>

        <Section
          title="Histórico de peso"
          empty={data.weights.length === 0}
          keepTogether={data.weights.length <= 15}
        >
          {data.weights.map((item, index) => {
            const change = weightChange(data.weights, index);
            return (
              <View key={item.id} style={[styles.item, styles.row, { paddingVertical: 3 }]} wrap={false}>
                <Text style={{ width: "25%" }}>{formatDate(item.measuredOn)}</Text>
                <Text style={[styles.bold, { width: "25%" }]}>{formatWeight(item.weightKg)}</Text>
                <Text style={styles.muted}>
                  {change === null ? "" : pdfText(formatWeightChange(change))}
                </Text>
              </View>
            );
          })}
        </Section>

        <Text style={styles.note}>
          Este documento reúne os registros disponíveis ao tutor na data de emissão. Consultas
          aparecem depois de finalizadas e exames depois de liberados pelo veterinário.
        </Text>
      </Page>
    </Document>
  );
}

// ── Peças ────────────────────────────────────────────────────────────────────

type Entry = [label: string, value: string | null | undefined];

// Registro curto vai inteiro para uma página. Acima disso precisa poder partir, senão um
// texto maior que a folha seria cortado.
const fitsOnePage = (...texts: (string | null)[]) => texts.join("").length < 1500;

const vetName = (vet: VeterinarianRef) => (vet.crmv ? `${vet.name} (CRMV ${vet.crmv})` : vet.name);

function Section({
  title,
  empty,
  keepTogether,
  children,
}: {
  title: string;
  empty?: boolean;
  keepTogether?: boolean;
  children: ReactNode;
}) {
  // O título e os itens ficam soltos na página (sem uma View em volta): o minPresenceAhead,
  // que impede o título de sobrar sozinho no pé da folha, não vale para o primeiro filho.
  const content = (
    <>
      <Text style={styles.sectionTitle} minPresenceAhead={80}>
        {title}
      </Text>
      {empty ? <Text style={styles.muted}>Nenhum registro.</Text> : children}
    </>
  );
  return keepTogether ? <View wrap={false}>{content}</View> : content;
}

// Rótulo em cima, valor embaixo, em duas colunas. Campos vazios não aparecem.
function Fields({ items, columns = 2 }: { items: Entry[]; columns?: 1 | 2 | 3 }) {
  const width = columns === 1 ? "100%" : columns === 2 ? "50%" : "33.3%";
  return (
    <View style={styles.fields}>
      {items
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <View key={label} style={[styles.field, { width }]}>
            <Text style={styles.fieldLabel}>{label}</Text>
            <Text>{value}</Text>
          </View>
        ))}
    </View>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <Text>
      <Text style={styles.bold}>{label}: </Text>
      {value}
    </Text>
  );
}

// "Dose: x · Frequência: y" em uma linha só.
function Inline({ items }: { items: Entry[] }) {
  const text = items
    .filter(([, value]) => value)
    .map(([label, value]) => `${label}: ${value}`)
    .join("  ·  ");
  return text ? <Text style={styles.muted}>{text}</Text> : null;
}

const VACCINE_COLUMNS = ["28%", "13%", "15%", "21%", "23%"];

function VaccineRow({ cells, header }: { cells: ReactNode[]; header?: boolean }) {
  return (
    <View style={{ flexDirection: "row" }}>
      {cells.map((cell, index) => (
        <Text
          key={index}
          style={[
            styles.cell,
            { width: VACCINE_COLUMNS[index] },
            header ? { color: MUTED, fontSize: 7.5 } : {},
          ]}
        >
          {cell}
        </Text>
      ))}
    </View>
  );
}

function Vaccine({ vaccine, all }: { vaccine: PetVaccine; all: PetVaccine[] }) {
  const overdue = vaccineDue(vaccine, all).kind === "overdue";
  const vet = vaccine.veterinarian;
  const responsible = vaccine.outsideClinic
    ? `Fora da clínica${vaccine.outsideProvider ? `: ${vaccine.outsideProvider}` : ""}`
    : vet
      ? [vet.name, vet.crmv && `CRMV ${vet.crmv}`].filter(Boolean).join("\n")
      : "-";

  return (
    <View style={styles.item} wrap={false}>
      <VaccineRow
        cells={[
          <Text key="name" style={styles.bold}>
            {vaccine.vaccine.name}
            {vaccine.doseNumber ? ` · ${vaccine.doseNumber}ª dose` : ""}
          </Text>,
          formatDate(vaccine.appliedOn),
          <Text key="next">
            {vaccine.nextDoseOn ? formatDate(vaccine.nextDoseOn) : "-"}
            {overdue && <Text style={styles.warning}>{"\n"}Atrasada</Text>}
          </Text>,
          [vaccine.batch, vaccine.manufacturer].filter(Boolean).join(" · ") || "-",
          responsible,
        ]}
      />
      <Inline
        items={[
          ["Local da aplicação", vaccine.applicationSite],
          ["Validade do lote", vaccine.batchExpiresOn && formatDate(vaccine.batchExpiresOn)],
          ["Observações", vaccine.notes],
        ]}
      />
      {vaccine.confirmation === "PENDENTE" && (
        <Text style={styles.warning}>Ainda não conferida por um veterinário desta clínica.</Text>
      )}
    </View>
  );
}

function ConsultationItem({ consultation }: { consultation: Consultation }) {
  const decimal = (value: number) => value.toLocaleString("pt-BR");

  const { anamnesis, diagnosis, conduct } = consultation;

  return (
    <View style={styles.item} wrap={!fitsOnePage(anamnesis, diagnosis, conduct)}>
      <View wrap={false}>
        <Text style={styles.bold}>
          {formatDateTime(consultation.consultedAt)} · {consultation.reason}
        </Text>
        <Text style={styles.muted}>{vetName(consultation.veterinarian)}</Text>
      </View>
      <Inline
        items={[
          ["Peso", consultation.weightKg != null ? formatWeight(consultation.weightKg) : null],
          ["Temperatura", consultation.temperature != null ? `${decimal(consultation.temperature)} °C` : null],
          ["Freq. cardíaca", consultation.heartRate != null ? `${consultation.heartRate} bpm` : null],
          ["Freq. respiratória", consultation.respiratoryRate != null ? `${consultation.respiratoryRate} mpm` : null],
        ]}
      />
      {consultation.anamnesis && <Line label="Anamnese" value={consultation.anamnesis} />}
      {consultation.diagnosis && <Line label="Diagnóstico" value={consultation.diagnosis} />}
      {consultation.conduct && <Line label="Conduta" value={consultation.conduct} />}
      {consultation.returnOn && <Line label="Retorno indicado" value={formatDate(consultation.returnOn)} />}
    </View>
  );
}

function ExamItem({ exam, annexNumbers }: { exam: PetExam; annexNumbers: Map<string, number> }) {
  return (
    <View style={styles.item} wrap={!fitsOnePage(exam.resultText, exam.notes)}>
      <View style={styles.itemHead} wrap={false}>
        <Text style={styles.bold}>{exam.examType.name}</Text>
        <Text style={styles.muted}>{EXAM_STATUS[exam.status].label}</Text>
      </View>
      <Inline
        items={[
          ["Solicitado em", exam.requestedOn && formatDate(exam.requestedOn)],
          ["Realizado em", exam.performedOn && formatDate(exam.performedOn)],
          ["Laboratório ou local", exam.laboratory],
          ["Solicitado por", exam.veterinarian && vetName(exam.veterinarian)],
        ]}
      />
      {exam.resultText && <Line label="Resultado" value={exam.resultText} />}
      {exam.notes && <Line label="Observações" value={exam.notes} />}
      {exam.files.map((file) => {
        const number = annexNumbers.get(file.id);
        return (
          <Text key={file.id} style={number ? styles.muted : styles.warning}>
            {number
              ? `Anexo ${number} (no final deste arquivo): ${file.originalName}`
              : `${file.originalName}: não foi possível incluir. Peça o arquivo à clínica.`}
          </Text>
        );
      })}
    </View>
  );
}
