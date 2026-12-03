import { ROUTES } from "../../routes/paths";
import { CalendarOutlined, DollarOutlined } from "@ant-design/icons";
import { Button, Card, Col, Descriptions, Row, Table } from "antd";
import { Link } from "react-router-dom";
import { PageHeader } from "../../components/GeneralComponents";
import StatusChip from "../../components/StatusChip";
import { mockLoan, mockPayments } from "../../mocks/data";

const cop = (value) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(value);
const columns = [
  { title: "Fecha", dataIndex: "date", key: "date" },
  { title: "Concepto", dataIndex: "concept", key: "concept" },
  {
    title: "Valor",
    dataIndex: "amount",
    key: "amount",
    render: (value) => cop(value),
  },
  { title: "Estado", dataIndex: "status", key: "status" },
];
export default function LoanPage() {
  return (
    <div className="portal-page">
      <PageHeader
        eyebrow="Mi préstamo"
        title="Tu préstamo está al día"
        description="Consulta tu saldo y el historial de pagos confirmados."
        action={<StatusChip status={mockLoan.status} />}
      />
      <Row gutter={[18, 18]}>
        <Col xs={24} md={8}>
          <Card className="metric-card">
            <DollarOutlined className="metric-icon" />
            <span>Saldo pendiente</span>
            <strong className="currency-value">{cop(mockLoan.balance)}</strong>
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card className="metric-card">
            <CalendarOutlined className="metric-icon" />
            <span>Próxima cuota</span>
            <strong className="currency-value">
              {cop(mockLoan.nextPayment)}
            </strong>
            <small>Vence el {mockLoan.nextPaymentDate}</small>
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card className="metric-card">
            <span>Progreso del préstamo</span>
            <strong className="currency-value">
              {mockLoan.paidInstallments} de {mockLoan.totalInstallments}
            </strong>
            <small>cuotas pagadas</small>
          </Card>
        </Col>
      </Row>
      <Card className="detail-card">
        <div className="card-heading">
          <h2>Pagos confirmados</h2>
          <Button type="primary">
            <Link to={ROUTES.applicant.schedule}>Ver cronograma completo</Link>
          </Button>
        </div>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={mockPayments}
          pagination={false}
          scroll={{ x: 600 }}
        />
      </Card>
      <Card className="detail-card">
        <Descriptions
          column={1}
          items={[
            { key: "1", label: "Número del préstamo", children: mockLoan.id },
            {
              key: "2",
              label: "Monto inicial",
              children: cop(mockLoan.amount),
            },
            {
              key: "3",
              label: "Estado",
              children: <StatusChip status={mockLoan.status} />,
            },
          ]}
        />
      </Card>
    </div>
  );
}
