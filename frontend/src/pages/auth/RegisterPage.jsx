import { ROUTES } from "../../routes/paths";
import { ArrowLeftOutlined, FileAddOutlined } from "@ant-design/icons";
import { Button, Card, Typography } from "antd";
import { Link } from "react-router-dom";

export default function RegisterPage() {
  return (
    <main className="register-page">
      <div className="register-intro">
        <Link to={ROUTES.home} className="brand-mark">
          <span className="brand-symbol">+</span>
          <span>Solidaridad <strong>Microfinanzas</strong></span>
        </Link>
        <div>
          <span className="eyebrow">Solicitudes sin crear una cuenta</span>
          <h1>Comienza con tu solicitud.</h1>
          <p>El proceso de microcrédito no requiere que el solicitante cree una cuenta o contraseña.</p>
        </div>
        <Link to={ROUTES.home}><ArrowLeftOutlined /> Volver al inicio</Link>
      </div>
      <Card className="register-card">
        <div className="login-icon"><FileAddOutlined /></div>
        <Typography.Title level={2}>¿Quieres solicitar un microcrédito?</Typography.Title>
        <p className="register-description">
          Presenta tu información mediante el formulario guiado. Al finalizar recibirás un número de solicitud y una credencial privada para consultar su estado.
        </p>
        <Link to={ROUTES.newApplication}>
          <Button type="primary" size="large" block>Iniciar solicitud</Button>
        </Link>
        <p className="register-login-link">
          ¿Ya presentaste una solicitud? <Link to={ROUTES.trackApplication}>Consultar seguimiento</Link>
        </p>
        <p className="register-login-link">
          ¿Eres funcionario de la cooperativa? <Link to={ROUTES.login}>Ingresar al sistema</Link>
        </p>
      </Card>
    </main>
  );
}
