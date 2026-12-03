export const ROUTES = {
  home: "/",
  login: "/iniciar-sesion",
  register: "/registro",
  forgotPassword: "/recuperar-contrasena",
  newApplication: "/nueva-solicitud",
  trackApplication: "/seguimiento",
  reconsideration: "/reconsideracion",
  unauthorized: "/sin-permisos",
  applicant: {
    root: "/portal-solicitante",
    application: "/portal-solicitante/mi-solicitud",
    loan: "/portal-solicitante/mi-prestamo",
    schedule: "/portal-solicitante/cronograma-pagos",
    help: "/portal-solicitante/ayuda",
  },
  internal: {
    root: "/portal-interno",
    applications: "/portal-interno/solicitudes",
    application: (id) => `/portal-interno/solicitudes/${id}`,
    applicationReview: (id) => `/portal-interno/solicitudes/${id}/evaluacion`,
    reconsiderations: "/portal-interno/reconsideraciones",
    applicants: "/portal-interno/solicitantes",
    applicant: (id) => `/portal-interno/solicitantes/${id}`,
    policies: "/portal-interno/politicas",
    loans: "/portal-interno/prestamos",
    arrears: "/portal-interno/mora",
    audit: "/portal-interno/auditoria",
    restructurings: "/portal-interno/reestructuraciones",
    reports: "/portal-interno/reportes",
    users: "/portal-interno/usuarios",
  },
};

export const roleHome = (role) =>
  role === "solicitante"
    ? ROUTES.applicant.root
    : role
      ? ROUTES.internal.root
      : ROUTES.login;
