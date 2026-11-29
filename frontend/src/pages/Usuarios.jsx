import { useEffect, useMemo, useState } from 'react';
import {
  Users,
  UserPlus,
  Search,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import CrearUsuarioModal from '../components/CrearUsuarioModal.jsx';
import { getUsuarios } from '../services/usuario.service';

import '../styles/usuarios.css';

const CLASE_ROL = {
  Admin: 'usuarios-rol-admin',
  Voluntario: 'usuarios-rol-voluntario',
  Veterinario: 'usuarios-rol-veterinario',
  Usuario: 'usuarios-rol-usuario',
};

const ROLES_FILTRO = ['Todos', 'Admin', 'Voluntario', 'Veterinario', 'Usuario'];

const Usuarios = () => {
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [mostrarCrear, setMostrarCrear] = useState(false);
  const [mensaje, setMensaje] = useState(null);
  const [version, setVersion] = useState(0);

  // Filtros y paginación estilo Donaciones / Eventos
  const [busqueda, setBusqueda] = useState('');
  const [rolFiltro, setRolFiltro] = useState('Todos');
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(10);

  useEffect(() => {
    let vigente = true;
    setLoading(true);

    getUsuarios()
      .then((data) => {
        if (!vigente) return;
        const lista = Array.isArray(data) ? data : [];
        setUsuarios([...lista].sort((a, b) => b.usuarioId - a.usuarioId));
        setError(null);
      })
      .catch((err) => {
        if (vigente) setError(err?.message || 'No se pudieron cargar los usuarios.');
      })
      .finally(() => {
        if (vigente) setLoading(false);
      });

    return () => {
      vigente = false;
    };
  }, [version]);

  // Reiniciar a página 1 cuando cambian filtros
  useEffect(() => {
    setPagina(1);
  }, [busqueda, rolFiltro, porPagina]);

  const resumen = useMemo(() => {
    const total = usuarios.length;
    const activas = usuarios.filter((u) => u.activo).length;
    const equipoInterno = usuarios.filter((u) =>
      ['Admin', 'Voluntario', 'Veterinario'].includes(u.rol)
    ).length;
    const usuariosComunidad = usuarios.filter((u) => u.rol === 'Usuario').length;
    return { total, activas, equipoInterno, usuariosComunidad };
  }, [usuarios]);

  const usuariosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return usuarios.filter((u) => {
      const coincideRol = rolFiltro === 'Todos' || u.rol === rolFiltro;
      if (!coincideRol) return false;
      if (!q) return true;
      return (
        String(u.usuarioNombre || '').toLowerCase().includes(q) ||
        String(u.rut || '').toLowerCase().includes(q) ||
        String(u.usuarioEmail || '').toLowerCase().includes(q)
      );
    });
  }, [usuarios, busqueda, rolFiltro]);

  const totalPaginas = Math.max(1, Math.ceil(usuariosFiltrados.length / porPagina));
  const paginaSegura = Math.min(pagina, totalPaginas);
  const inicio = (paginaSegura - 1) * porPagina;
  const usuariosPagina = usuariosFiltrados.slice(inicio, inicio + porPagina);

  const obtenerInicial = (nombre) =>
    (nombre?.trim()?.charAt(0) || 'U').toUpperCase();

  return (
    <div className="usuarios-pagina">
      <div className="usuarios-contenedor">
        {/* Encabezado */}
        <div className="usuarios-encabezado">
          <div>
            <span className="usuarios-insignia">
              <Users />
              Administración del Refugio
            </span>
            <h1 className="usuarios-titulo">Gestión de Usuarios</h1>
            <p className="usuarios-subtitulo">
              Consulta las cuentas registradas, filtra por rol y crea nuevos perfiles internos o comunitarios.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setMostrarCrear(true)}
            className="usuarios-btn-nuevo"
          >
            <UserPlus />
            Nuevo usuario
          </button>
        </div>

        {/* Mensaje de confirmación */}
        {mensaje && (
          <div role="status" className="usuarios-alerta-exito">
            <span className="usuarios-alerta-texto">
              <CheckCircle2 />
              {mensaje}
            </span>
            <button
              type="button"
              onClick={() => setMensaje(null)}
              className="usuarios-alerta-cerrar"
              aria-label="Cerrar mensaje"
            >
              <X />
            </button>
          </div>
        )}

        {/* Tarjetas de resumen */}
        <div className="usuarios-resumen-grid">
          <div className="usuarios-resumen-tarjeta">
            <p className="usuarios-resumen-etiqueta">Total cuentas</p>
            <p className="usuarios-resumen-valor">{resumen.total}</p>
          </div>

          <div className="usuarios-resumen-tarjeta">
            <p className="usuarios-resumen-etiqueta">Cuentas activas</p>
            <p className="usuarios-resumen-valor usuarios-resumen-valor--activas">
              {resumen.activas}
            </p>
          </div>

          <div className="usuarios-resumen-tarjeta">
            <p className="usuarios-resumen-etiqueta">Equipo interno</p>
            <p className="usuarios-resumen-valor usuarios-resumen-valor--equipo">
              {resumen.equipoInterno}
            </p>
          </div>

          <div className="usuarios-resumen-tarjeta">
            <p className="usuarios-resumen-etiqueta">Usuarios registrados</p>
            <p className="usuarios-resumen-valor">{resumen.usuariosComunidad}</p>
          </div>
        </div>

        {/* Barra de búsqueda y filtros por rol */}
        <div className="usuarios-filtros-barra">
          <div className="usuarios-buscador">
            <Search className="usuarios-buscador-icono" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre, RUT o correo..."
              className="usuarios-buscador-input"
            />
          </div>

          <div className="usuarios-filtros-roles">
            {ROLES_FILTRO.map((rol) => {
              const activo = rolFiltro === rol;
              return (
                <button
                  key={rol}
                  type="button"
                  onClick={() => setRolFiltro(rol)}
                  className={`usuarios-filtro-chip ${
                    activo ? 'usuarios-filtro-chip--activo' : ''
                  }`}
                >
                  {rol}
                </button>
              );
            })}
          </div>
        </div>

        {/* Contenido principal: carga / error / tabla */}
        {loading ? (
          <div className="usuarios-cargando">
            <div className="usuarios-spinner" />
            <p>Cargando usuarios...</p>
          </div>
        ) : error ? (
          <div role="alert" className="usuarios-error">
            {error}
          </div>
        ) : (
          <div className="usuarios-tabla-tarjeta">
            <div className="usuarios-tabla-scroll">
              <table className="usuarios-tabla">
                <thead>
                  <tr>
                    <th>Usuario</th>
                    <th>RUT</th>
                    <th>Correo electrónico</th>
                    <th>Rol</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {usuariosPagina.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="usuarios-tabla-vacio">
                        No se encontraron usuarios que coincidan con el filtro aplicado.
                      </td>
                    </tr>
                  ) : (
                    usuariosPagina.map((u) => (
                      <tr key={u.usuarioId}>
                        <td>
                          <div className="usuarios-celda-nombre">
                            <span className="usuarios-avatar">
                              {obtenerInicial(u.usuarioNombre)}
                            </span>
                            <span className="usuarios-nombre">
                              {u.usuarioNombre}
                            </span>
                          </div>
                        </td>
                        <td className="usuarios-rut">{u.rut}</td>
                        <td className="usuarios-email">{u.usuarioEmail}</td>
                        <td>
                          <span
                            className={`usuarios-badge ${
                              CLASE_ROL[u.rol] || CLASE_ROL.Usuario
                            }`}
                          >
                            {u.rol === 'Admin' && <ShieldCheck />}
                            {u.rol}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`usuarios-badge ${
                              u.activo
                                ? 'usuarios-estado-activa'
                                : 'usuarios-estado-inactiva'
                            }`}
                          >
                            {u.activo ? <CheckCircle2 /> : <XCircle />}
                            {u.activo ? 'Activa' : 'Inactiva'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Paginación estilo Gmail (10 / 25 / 50) */}
            {usuariosFiltrados.length > 0 && (
              <div className="usuarios-paginacion">
                <div className="usuarios-paginacion-tamano">
                  <span>Mostrar:</span>
                  <select
                    value={porPagina}
                    onChange={(e) => setPorPagina(Number(e.target.value))}
                    className="usuarios-paginacion-select"
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                  <span>por página</span>
                </div>

                <div className="usuarios-paginacion-controles">
                  <span>
                    {inicio + 1}–{Math.min(inicio + porPagina, usuariosFiltrados.length)} de{' '}
                    {usuariosFiltrados.length}
                  </span>
                  <div className="usuarios-paginacion-botones">
                    <button
                      type="button"
                      disabled={paginaSegura <= 1}
                      onClick={() => setPagina((p) => Math.max(1, p - 1))}
                      className="usuarios-paginacion-btn"
                      aria-label="Página anterior"
                    >
                      <ChevronLeft />
                    </button>
                    <button
                      type="button"
                      disabled={paginaSegura >= totalPaginas}
                      onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                      className="usuarios-paginacion-btn"
                      aria-label="Página siguiente"
                    >
                      <ChevronRight />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {mostrarCrear && (
        <CrearUsuarioModal
          onClose={() => setMostrarCrear(false)}
          onSuccess={(creado) => {
            setMostrarCrear(false);
            setMensaje(`Cuenta creada: ${creado.usuarioNombre} (${creado.rol}).`);
            setVersion((v) => v + 1);
          }}
        />
      )}
    </div>
  );
};

export default Usuarios;