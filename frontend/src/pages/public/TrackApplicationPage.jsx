import { ROUTES } from "../../routes/paths";
import { useState } from "react";
import { Alert, Button, Card, Form, Input, Result, Tag, Typography } from "antd";
import { Link } from "react-router-dom";
import { getPublicLoanPortal } from "../../services/applicationService";
import PublicLoanPortalPanel from "../../components/PublicLoanPortalPanel";

const statusLabels = {
  PENDING_ASSIGNMENT: "Pendiente de asignación",
  SUBMITTED: "Recibida",
  UNDER_REVIEW: "En revisión",
  NEEDS_INFORMATION: "Requiere información",
  APPROVED: "Aprobada",
  APPROVED_WITH_CONDITIONS: "Aprobada con condiciones",
  REJECTED: "No aprobada",
  CANCELLED: "Cancelada"
};

export default function TrackApplicationPage() {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [loanPortal, setLoanPortal] = useState(null);

  const onFinish = async (values) => {
    setLoading(true);
    setError("");
    setResult(null);
    setLoanPortal(null);
    const credentials = {
      applicationNumber: values.applicationNumber.trim(),
      accessToken: values.accessToken.trim()
    };
    try {
      const financialPortal = await getPublicLoanPortal(credentials);
      setResult(financialPortal);
      setLoanPortal(financialPortal);
      form.setFieldValue("accessToken", "");
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || "No fue posible consultar la solicitud. Verifica los datos e inténtalo nuevamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="register-page track-application-page">
      <section className="register-intro">
        <Link to={ROUTES.home} className="brand-mark"><span className="brand-symbol">+</span><span>Solidaridad <strong>Microfinanzas</strong></span></Link>
        <div>
          <span className="eyebrow">Seguimiento seguro</span>
          <h1>Consulta tu solicitud y tu crédito.</h1>
          <p>Ingresa el número de caso y el código privado que recibiste al registrar tu solicitud. No necesitas crear una cuenta.</p>
        </div>
        <Link to={ROUTES.home}>Volver a la página principal</Link>
      </section>
      <Card className="register-card track-application-form">
        <Typography.Title level={2}>Consultar solicitud</Typography.Title>
        <p className="register-description">Por seguridad, ambos datos son necesarios. El código privado no se envía en la dirección de la página.</p>
        {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 18 }} />}
        <Form form={form} layout="vertical" onFinish={onFinish}>
          <Form.Item name="applicationNumber" label="Número de solicitud" rules={[{ required: true, message: "Ingresa el número de solicitud." }]}>
            <Input size="large" autoComplete="off" placeholder="MC-2026-XXXXXXXX" />
          </Form.Item>
          <Form.Item name="accessToken" label="Código privado de consulta" rules={[{ required: true, message: "Ingresa el código privado." }]}>
            <Input.Password size="large" autoComplete="off" />
          </Form.Item>
          <Button htmlType="submit" type="primary" size="large" block loading={loading}>Consultar solicitud y cronograma</Button>
        </Form>
        {result && (
          <Result
            status="info"
            title="Solicitud encontrada"
            subTitle={result.applicationNumber}
            extra={
              <div>
                <Tag color="blue">{statusLabels[result.status] || result.status}</Tag>
                {result.status === "REJECTED" && <p><Link to={ROUTES.reconsideration}>Solicitar reconsideración</Link></p>}
                <p style={{ marginTop: 12 }}>Fecha de registro: {new Date(result.createdAt).toLocaleString("es-CO")}</p>
                <p>Última actualización: {new Date(result.updatedAt).toLocaleString("es-CO")}</p>
              </div>
            }
          />
        )}
      </Card>
      {loanPortal && (
        <div className="track-application-loan">
          <PublicLoanPortalPanel data={loanPortal} />
        </div>
      )}
    </main>
  );
}
