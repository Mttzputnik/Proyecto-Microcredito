import { ROUTES } from "../../routes/paths";
import { ArrowLeftOutlined, LockOutlined, SafetyCertificateOutlined } from "@ant-design/icons";
import { Button, Card, Typography } from "antd";
import { Link } from "react-router-dom";

export default function ForgotPasswordPage() {
  return (
    <main className="login-page">
      <div className="login-aside">
        <div className="brand-mark">
          <span className="brand-symbol">+</span>
          <span>Solidaridad <strong>Microfinanzas</strong></span>
        </div>
        <div>
          <span className="eyebrow">Acceso seguro</span>
          <h1>Recuperación de acceso.</h1>
          <p>La recuperación automática de contraseñas todavía no está habilitada.</p>
        </div>
        <div className="login-assurance">
          <SafetyCertificateOutlined />
          <span>No compartas tu contraseña con otras personas.</span>
        </div>
      </div>
      <Card className="login-card">
        <div className="login-card-heading">
          <div className="login-icon"><LockOutlined /></div>
          <Typography.Title level={2}>¿Olvidaste tu contraseña?</Typography.Title>
          <p>Por ahora, solicita al administrador de la cooperativa que gestione la recuperación de tu acceso.</p>
        </div>
        <Link to={ROUTES.login}>
          <Button type="primary" size="large" block>Volver al ingreso</Button>
        </Link>
        <Button type="link" block icon={<ArrowLeftOutlined />}>
          <Link to={ROUTES.home}>Volver al inicio</Link>
        </Button>
      </Card>
    </main>
  );
}
