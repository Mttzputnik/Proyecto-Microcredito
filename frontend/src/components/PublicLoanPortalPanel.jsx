import { useMemo } from "react";
import { Alert, Button, Card, Collapse, Descriptions, Empty, Row, Col, Statistic, Table, Tag } from "antd";
import { DownloadOutlined } from "@ant-design/icons";

const cop = (value) => new Intl.NumberFormat("es-CO", {
  style: "currency", currency: "COP", maximumFractionDigits: 0
}).format(Number(value) || 0);

const date = (value) => value
  ? new Date(value).toLocaleDateString("es-CO", { year: "numeric", month: "short", day: "2-digit", timeZone: "UTC" })
  : "—";

const statusLabels = {
  PAID: "Pagada",
  PENDING: "Pendiente",
  PARTIALLY_PAID: "Pago parcial",
  OVERDUE: "Vencida"
};
const statusColors = { PAID: "success", PENDING: "processing", PARTIALLY_PAID: "warning", OVERDUE: "error" };

const scheduleColumns = [
  { title: "Cuota", dataIndex: "installment", key: "installment", render: (value) => `#${value}` },
  { title: "Vencimiento", dataIndex: "dueDate", key: "dueDate", render: date },
  { title: "Capital", dataIndex: "principal", key: "principal", render: cop },
  { title: "Interés", dataIndex: "interest", key: "interest", render: cop },
  { title: "Valor cuota", dataIndex: "totalDue", key: "totalDue", render: cop },
  { title: "Abonado", dataIndex: "paidAmount", key: "paidAmount", render: cop },
  { title: "Pendiente", dataIndex: "outstanding", key: "outstanding", render: (value) => <strong>{cop(value)}</strong> },
  {
    title: "Estado", dataIndex: "displayStatus", key: "displayStatus",
    render: (value, row) => <span><Tag color={statusColors[value] || "default"}>{statusLabels[value] || value}</Tag>{row.overdueDays > 0 && <small> {row.overdueDays} días</small>}</span>
  }
];

const paymentColumns = [
  { title: "Fecha de pago", dataIndex: "paymentDate", key: "paymentDate", render: date },
  { title: "Valor recibido", dataIndex: "amount", key: "amount", render: cop },
  { title: "Estado", dataIndex: "status", key: "status", render: () => <Tag color="success">Confirmado</Tag> }
];

function HistoricalSchedule({ version, installments }) {
  const columns = [
    { title: "Cuota", dataIndex: "installment", key: "installment" },
    { title: "Vencimiento", dataIndex: "dueDate", key: "dueDate", render: date },
    { title: "Capital", dataIndex: "principal", key: "principal", render: cop },
    { title: "Interés", dataIndex: "interest", key: "interest", render: cop },
    { title: "Valor", dataIndex: "totalDue", key: "totalDue", render: cop },
    { title: "Abonado", dataIndex: "paidAmount", key: "paidAmount", render: cop },
    { title: "Estado histórico", dataIndex: "status", key: "status", render: (value) => statusLabels[value] || value }
  ];
  return <div><p>Versión {version} · Cronograma sustituido por una reestructuración posterior.</p><Table rowKey="installment" size="small" pagination={false} columns={columns} dataSource={installments} scroll={{ x: 650 }} /></div>;
}

export default function PublicLoanPortalPanel({ data }) {
  const loan = data?.loan;
  const historyItems = useMemo(() => (loan?.scheduleHistory || []).map((entry) => ({
    key: String(entry.version),
    label: `Cronograma anterior · Versión ${entry.version}`,
    children: <HistoricalSchedule version={entry.version} installments={entry.installments} />
  })), [loan?.scheduleHistory]);

  if (!loan) {
    return <Card style={{ marginTop: 20 }}><Empty description="Tu solicitud todavía no tiene un préstamo formalizado." /><p style={{ textAlign: "center" }}>Cuando el crédito sea formalizado y desembolsado, podrás consultar aquí tus cuotas y pagos.</p></Card>;
  }

  const schedule = loan.schedule || [];
  return (
    <section className="public-loan-portal" aria-label="Información de mi crédito">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, margin: "24px 0 12px" }}>
        <h2>Mi crédito y cronograma de pagos</h2>
        <Button icon={<DownloadOutlined />} onClick={() => window.print()}>Imprimir / Guardar PDF</Button>
      </div>
      <Card style={{ marginBottom: 16 }}>
        <Descriptions column={{ xs: 1, sm: 2, md: 3 }} items={[
          { key: "number", label: "Número de préstamo", children: loan.loanNumber },
          { key: "status", label: "Estado", children: loan.status },
          { key: "disbursement", label: "Fecha de desembolso", children: date(loan.disbursementDate) },
          { key: "principal", label: "Monto inicial", children: cop(loan.principal) },
          { key: "rate", label: "Tasa anual", children: `${(loan.annualRate * 100).toFixed(2)} %` },
          { key: "term", label: "Plazo", children: `${loan.termMonths} meses` }
        ]} />
      </Card>
      <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={8}><Card><Statistic title="Saldo pendiente" value={loan.balance} formatter={cop} /></Card></Col>
        <Col xs={24} sm={8}><Card><Statistic title="Total abonado al cronograma vigente" value={loan.paidAmount} formatter={cop} /></Card></Col>
        <Col xs={24} sm={8}><Card><Statistic title="Próxima cuota" value={loan.nextInstallment?.outstanding ?? 0} formatter={cop} /><small>{loan.nextInstallment ? `Cuota #${loan.nextInstallment.installment} · vence ${date(loan.nextInstallment.dueDate)}` : "No hay cuotas pendientes"}</small></Card></Col>
      </Row>
      {loan.nextInstallment?.overdueDays > 0 && <Alert type="warning" showIcon message={`Tu cuota presenta ${loan.nextInstallment.overdueDays} días de retraso.`} description="Comunícate con la cooperativa para recibir orientación sobre tu obligación." style={{ marginBottom: 16 }} />}
      <Card title="Cronograma vigente" style={{ marginBottom: 16 }}>
        {schedule.length
          ? <Table rowKey="installment" columns={scheduleColumns} dataSource={schedule} pagination={{ pageSize: 10, showSizeChanger: false }} scroll={{ x: 900 }} />
          : <Empty description="El cronograma estará disponible cuando se registre el desembolso del crédito." />}
      </Card>
      <Card title="Historial de pagos confirmados" style={{ marginBottom: 16 }}>
        <Table rowKey={(record, index) => `${record.paymentDate}-${record.amount}-${index}`} columns={paymentColumns} dataSource={loan.payments || []} pagination={{ pageSize: 5, showSizeChanger: false }} locale={{ emptyText: "Todavía no hay pagos confirmados." }} />
      </Card>
      {historyItems.length > 0 && <Card title="Cronogramas anteriores"><Collapse items={historyItems} /></Card>}
      <p style={{ color: "#667085", marginTop: 12 }}>La información corresponde al último registro disponible. Los pagos se reflejan cuando son confirmados por la cooperativa.</p>
    </section>
  );
}
