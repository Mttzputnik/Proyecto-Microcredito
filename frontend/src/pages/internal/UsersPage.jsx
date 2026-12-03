import { useCallback, useEffect, useState } from "react";
import { PlusOutlined, ReloadOutlined, TeamOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Form, Input, Modal, Select, Space, Table, Tag, Typography, message } from "antd";
import { PageHeader } from "../../components/GeneralComponents";
import { userService } from "../../services/userService";

const roleOptions = [
  { value: "ADMIN", label: "Administrador técnico" },
  { value: "CREDIT_OFFICER", label: "Oficial de crédito" },
  { value: "analista_riesgo", label: "Analista de riesgo" },
  { value: "administrativo", label: "Área administrativa" },
  { value: "comite_supervisor", label: "Comité supervisor" },
  { value: "AUDITOR", label: "Auditor (rol legado)" },
];
const roleLabels = Object.fromEntries(roleOptions.map(({ value, label }) => [value, label]));

export default function UsersPage() {
  const [form] = Form.useForm();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setUsers(await userService.list());
    } catch (err) {
      setError(err.response?.data?.message || "No fue posible consultar los usuarios internos.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadUsers(); }, [loadUsers]);

  const createUser = async (values) => {
    setSaving(true);
    setError("");
    try {
      await userService.create({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
        role: values.role,
      });
      message.success("Usuario interno creado correctamente.");
      form.resetFields();
      setModalOpen(false);
      await loadUsers();
    } catch (err) {
      const detail = err.response?.data?.message || "No fue posible crear el usuario.";
      setError(detail);
      message.error(detail);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { title: "Nombre", key: "name", render: (_, user) => `${user.firstName} ${user.lastName}` },
    { title: "Correo electrónico", dataIndex: "email", key: "email" },
    { title: "Rol", dataIndex: "role", key: "role", render: (role) => <Tag color={role === "ADMIN" ? "blue" : "default"}>{roleLabels[role] || role}</Tag> },
    { title: "Estado", dataIndex: "active", key: "active", render: (active) => <Tag color={active ? "success" : "default"}>{active ? "Activo" : "Inactivo"}</Tag> },
    { title: "Creado", dataIndex: "createdAt", key: "createdAt", render: (value) => value ? new Date(value).toLocaleString("es-CO") : "—" },
  ];

  return (
    <div className="internal-page">
      <PageHeader
        eyebrow="Administración del sistema"
        title="Usuarios internos"
        description="Crea y consulta las cuentas de acceso del personal de la cooperativa."
        action={<Space wrap>
          <Button icon={<ReloadOutlined />} onClick={loadUsers} loading={loading}>Actualizar</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setError(""); setModalOpen(true); }}>Crear usuario</Button>
        </Space>}
      />
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}
      <Card className="detail-card">
        <Space align="center" style={{ marginBottom: 16 }}>
          <TeamOutlined />
          <Typography.Text strong>{users.length} cuentas internas</Typography.Text>
        </Space>
        <Table rowKey="id" columns={columns} dataSource={users} loading={loading}
          pagination={{ pageSize: 10, showSizeChanger: true }}
          locale={{ emptyText: "No hay usuarios internos registrados." }}
          scroll={{ x: 720 }} />
      </Card>
      <Modal title="Crear usuario interno" open={modalOpen}
        onCancel={() => { if (!saving) { setModalOpen(false); form.resetFields(); } }}
        footer={null} destroyOnHidden>
        <Typography.Paragraph type="secondary">
          La cuenta tendrá el rol seleccionado. La contraseña inicial debe comunicarse al funcionario de forma segura.
        </Typography.Paragraph>
        <Form form={form} layout="vertical" onFinish={createUser}>
          <Form.Item name="firstName" label="Nombres" rules={[{ required: true, min: 2, max: 80, whitespace: true, message: "Ingresa al menos 2 caracteres." }]}>
            <Input autoComplete="given-name" maxLength={80} />
          </Form.Item>
          <Form.Item name="lastName" label="Apellidos" rules={[{ required: true, min: 2, max: 100, whitespace: true, message: "Ingresa al menos 2 caracteres." }]}>
            <Input autoComplete="family-name" maxLength={100} />
          </Form.Item>
          <Form.Item name="email" label="Correo electrónico" rules={[{ required: true, type: "email", message: "Ingresa un correo válido." }]}>
            <Input autoComplete="email" />
          </Form.Item>
          <Form.Item name="role" label="Rol" rules={[{ required: true, message: "Selecciona un rol." }]}>
            <Select options={roleOptions} placeholder="Selecciona el rol del funcionario" />
          </Form.Item>
          <Form.Item name="password" label="Contraseña inicial" rules={[{ required: true, min: 8, max: 72, message: "Debe tener entre 8 y 72 caracteres." }]}>
            <Input.Password autoComplete="new-password" />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0 }}>
            <Space>
              <Button type="primary" htmlType="submit" loading={saving}>Crear cuenta</Button>
              <Button onClick={() => { setModalOpen(false); form.resetFields(); }} disabled={saving}>Cancelar</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
