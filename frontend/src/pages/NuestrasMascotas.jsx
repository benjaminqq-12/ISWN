import { useEffect, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import MascotaCard from '../components/MascotaCard.jsx';
import {
  actualizarMascota,
  crearMascota,
  eliminarMascota,
  getMascotaInterna,
  getMascotas,
  getMascotasInternas,
  revisarMascotasLote,  
  eliminarMascotasLote,
} from '../services/mascota.service';
import '../styles/home.css';
import '../styles/mascotas.css';
import MascotaFormulario, { obtenerDatosFormularioMascota } from "../components/MascotaFormulario.jsx";

const NuestrasMascotas = () => {
  const { session } = useOutletContext();
  const [mascotas, setMascotas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [formVisible, setFormVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [mascotaEnEdicion, setMascotaEnEdicion] = useState(null);
  const [mascotaOcupadaId, setMascotaOcupadaId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [modoSeleccion, setModoSeleccion] = useState(false);
  const [seleccionadas, setSeleccionadas] = useState([]);
  const [eliminandoVarias, setEliminandoVarias] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [filtroEspecie, setFiltroEspecie] = useState("Todas"); 

  const formRef = useRef(null);
  const puedeGestionar = session?.user?.activo === true &&
    ["Admin", "Voluntario", "Veterinario"].includes(
      session?.user?.rol
    );
  const mascotasVisibles = puedeGestionar
    ? mascotas
    : mascotas.filter(
        (mascota) => mascota.mascota_estado === "En Refugio"
      );

  const normalizarTexto = (texto) =>
  String(texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

  const mascotasFiltradas = mascotasVisibles.filter((mascota) => {
    const coincideNombre = normalizarTexto(
      mascota.mascota_nombreCompleto
    ).includes(normalizarTexto(busqueda));

    const coincideEspecie =
      filtroEspecie === "Todas" ||
      mascota.mascota_especie === filtroEspecie;

    return coincideNombre && coincideEspecie;
  });

  function cambiarModoSeleccion() {
    if (!puedeGestionar || eliminandoVarias) return;

    if (modoSeleccion) {
      setModoSeleccion(false);
      setSeleccionadas([]);
      return;
    }

    // Cerrar el formulario de registro o edición.
    setFormVisible(false);
    setMascotaEnEdicion(null);
    setFormError("");
    setSuccessMessage("");

    setActionError("");
    setActionMessage("");
    setSeleccionadas([]);
    setModoSeleccion(true);
  }

  function alternarSeleccion(mascotaId) {
    if (!puedeGestionar || eliminandoVarias) return;

    setSeleccionadas((actuales) =>
      actuales.includes(mascotaId)
        ? actuales.filter((id) => id !== mascotaId)
        : [...actuales, mascotaId]
    );
  }

  function seleccionarTodas(marcar) {
    if (!puedeGestionar || eliminandoVarias) return;

    setSeleccionadas(
      marcar ? mascotasFiltradas.map((mascota) => mascota.mascota_id) : []
    );
  }

  useEffect(() => {
    let vigente = true;

    setLoading(true);
    setError(null);
    setMascotas([]);

    const peticion = puedeGestionar
      ? getMascotasInternas()
      : getMascotas();

    peticion
      .then((datos) => {
        if (vigente) {
          setMascotas(datos);
        }
      })
      .catch((error) => {
        console.error("Error al cargar mascotas:", error);

        if (vigente) {
          setError(
            error.cause?.response?.data?.message ||
            error.message ||
            "No se pudieron cargar las mascotas."
          );
        }
      })
      .finally(() => {
        if (vigente) {
          setLoading(false);
        }
      });
    return () => {
      vigente = false;
    };
  }, [puedeGestionar, session?.token]);

  useEffect(() => {
    setModoSeleccion(false);
    setSeleccionadas([]);
  }, [session?.token, puedeGestionar]);

  useEffect(() => {
    if (formVisible) formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [formVisible, mascotaEnEdicion]);

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");
    setSuccessMessage("");
    setSaving(true);

    const form = event.currentTarget;
    const mascota = obtenerDatosFormularioMascota(form, mascotaEnEdicion);

    try {
      if (mascotaEnEdicion) {
        const mascotaActualizada = await actualizarMascota(
          mascotaEnEdicion.mascota_id,
          mascota,
          session.token
        );
        setMascotas((actuales) => actuales.map((actual) => (
          actual.mascota_id === mascotaActualizada.mascota_id ? mascotaActualizada : actual
        )));
        setSuccessMessage("Los datos de la mascota se actualizaron correctamente.");
      } else {
        const mascotaCreada = await crearMascota(mascota, session.token);
        setMascotas((actuales) => [mascotaCreada, ...actuales]);
        setSuccessMessage("La mascota se registró correctamente.");
      }
      form.reset();
      setFormVisible(false);
      setMascotaEnEdicion(null);
    } catch (submitError) {
      setFormError(submitError.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleEditar(mascota) {
    setActionError("");
    setActionMessage("");
    setFormError("");
    setSuccessMessage("");
    setFormVisible(false);
    setMascotaOcupadaId(mascota.mascota_id);
    try {
      const datosInternos = await getMascotaInterna(mascota.mascota_id, session.token);
      setMascotaEnEdicion(datosInternos);
      setFormVisible(true);
    } catch (error) {
      setActionError(error.message);
    } finally {
      setMascotaOcupadaId(null);
    }
  }

  async function handleEliminar(mascota) {
    const confirmar = window.confirm(`¿Seguro que quieres eliminar a ${mascota.mascota_nombreCompleto}?`);
    if (!confirmar) return;

    setActionError("");
    setActionMessage("");
    setMascotaOcupadaId(mascota.mascota_id);
    try {
      await eliminarMascota(mascota.mascota_id, session.token);
      setMascotas((actuales) => actuales.filter(
        (actual) => actual.mascota_id !== mascota.mascota_id
      ));
      setActionMessage(`${mascota.mascota_nombreCompleto} fue eliminada.`);
    } catch (error) {
      setActionError(error.message);
    } finally {
      setMascotaOcupadaId(null);
    }
  }

  async function handleEliminarSeleccionadas() {
    if (!puedeGestionar || !modoSeleccion || eliminandoVarias) {
      return;
    }

    const ids = mascotasVisibles
      .filter((mascota) => seleccionadas.includes(mascota.mascota_id))
      .map((mascota) => mascota.mascota_id);

    if (ids.length === 0) return;

    setEliminandoVarias(true);
    setActionError("");
    setActionMessage("");

    try {
      // 1. Revisar las relaciones del lote.
      const revision = await revisarMascotasLote(ids, session.token);

      const bloqueadas = revision.mascotas.filter((mascota) => mascota.estado === "bloqueada");

      const requierenConfirmacion =
        revision.mascotas.filter((mascota) => mascota.estado === "confirmacion");

      const confirmadas = [];

      // Excluir desde el comienzo las mascotas bloqueadas.
      const canceladas = bloqueadas.map((mascota) => mascota.id);

      // 2. Informar qué mascotas no pueden eliminarse.
      if (bloqueadas.length > 0) {
        const detalle = bloqueadas
          .map((mascota) => {
            const registros = mascota.registrosProtegidos
              .map((registro) => `${registro.tipo} (${registro.cantidad})`).join(", ");
            return (
              `- ${mascota.nombre} (ID ${mascota.id})\n` +
              `  Registros: ${registros}`
            );
          })
          .join("\n\n");

        window.alert(
          "Las siguientes mascotas no pueden eliminarse " +
          "porque tienen registros protegidos:\n\n" +
          detalle +
          "\n\nDebes gestionar sus registros desde los " +
          "módulos correspondientes antes de intentar " +
          "eliminarlas nuevamente.\n\n" +
          "Estas mascotas se excluirán automáticamente del lote."
        );
      }

      // 3. Solicitar confirmación individual
      // únicamente para relaciones en cascada.
      for (const mascota of requierenConfirmacion) {
        const detalle = mascota.registrosCascada
          .map((registro) => `- ${registro.tipo}: ${registro.cantidad}`).join("\n");
        const aceptar = window.confirm(
          `La mascota "${mascota.nombre}" tiene ` +
          "registros que se eliminarán automáticamente:\n\n" +
          detalle +
          "\n\n¿Deseas eliminar esta mascota junto con " +
          "sus registros asociados?\n\n" +
          "Esta acción no se puede deshacer."
        );

        if (aceptar) {
          confirmadas.push({id: mascota.id, firma: mascota.firma,});
        } else {
          canceladas.push(mascota.id);
        }
      }

      // 4. Calcular cuántas mascotas quedan autorizadas.
      const cantidadPorEliminar = ids.length - canceladas.length;

      if (cantidadPorEliminar > 0) {
        const confirmarLote = window.confirm(
          `¿Estás seguro que deseas eliminar ` + `${cantidadPorEliminar} ` + `${cantidadPorEliminar === 1
            ? "mascota"
            : "mascotas"}?\n\n` +
          "Esta acción es irreversible."
        );

        if (!confirmarLote) {
          setActionMessage("Operación cancelada. No se eliminó ninguna mascota.");
          return;
        }
      }

      // 5. El backend volverá a comprobar las relaciones.
      const resultado = await eliminarMascotasLote({ids, confirmadas, canceladas, }, session.token);

      if (!resultado || !Array.isArray(resultado.idsEliminados)) {
        throw new Error(
          "El backend confirmó la operación, pero no devolvió " +
          "la lista de IDs eliminados en el formato esperado. " +
          "Actualiza el catálogo antes de repetir la eliminación."
        );
      }

      // Usar un conjunto para consultar los IDs eliminados.
      const idsEliminados = new Set(
        resultado.idsEliminados.map(Number)
      );

      // 6. Quitar únicamente las mascotas eliminadas.
      setMascotas((actuales) =>
        actuales.filter((mascota) => !idsEliminados.has(Number(mascota.mascota_id) ))
      );

      // 7. Mostrar el resumen.
      setActionMessage(resultado.mensaje);

      if (resultado.bloqueadas?.length > 0) {
        const nombres = resultado.bloqueadas.map((mascota) => mascota.nombre).join(", ");

        setActionError(`No se eliminaron las siguientes mascotas ` + `porque tienen registros protegidos: ${nombres}.`);
      }

      setModoSeleccion(false);
      setSeleccionadas([]);

    } catch (error) {
        console.error("Error en eliminación múltiple:", error);

        const respuesta =
          error.cause?.response?.data ??
          error.response?.data;

        const codigo =
          error.cause?.response?.status ??
          error.response?.status;

        console.error("Código HTTP:", codigo);
        console.error("Respuesta del backend:", respuesta);

        if (respuesta?.details?.codigo === "REVISION_REQUERIDA") {
          setActionError(
            "Los registros asociados de una o más mascotas " +
            "requieren una nueva confirmación. " +
            "Vuelve a presionar Eliminar seleccionadas para " +
            "revisar la información actual."
          );
        } else {
          setActionError(
            respuesta?.message ||
            error.message ||
            "No se pudo procesar la eliminación múltiple."
          );
        }
      } finally {
      setEliminandoVarias(false);
      }
  }

  if (loading) return <p>Cargando mascotas...</p>;
  if (error) return <p>{error}</p>;

  return (
    <div className="mascotas-page">
      <div className="mascotas-heading">
        <div>
          <h1>Nuestras Mascotas</h1>
          <p>Conoce a los animales que buscan un hogar.</p>
        </div>
        {puedeGestionar && (
          <div className="mascotas-heading-actions">
            <button
              type="button"
              className={`mascotas-btn-multiple ${
                modoSeleccion ? "activo" : ""
              }`}
              onClick={cambiarModoSeleccion}
              disabled={eliminandoVarias}
              aria-pressed={modoSeleccion}
            >
              <span aria-hidden="true">☑</span>
              {modoSeleccion ? "Cancelar selección" : "Seleccionar varias"}
            </button>
            
            <button
              className="btn-primary"
              type="button"
              disabled={modoSeleccion || eliminandoVarias}
              onClick={() => {
                setFormVisible((visible) => !visible);
                setMascotaEnEdicion(null);
                setFormError("");
                setSuccessMessage("");
                setActionError("");
                setActionMessage("");
              }}
            >
              {formVisible ? "Cancelar" : "Registrar mascota"}
            </button>
        </div>
      )}
      {puedeGestionar && modoSeleccion && (
        <div className="mascotas-seleccion-barra">

          <label className="mascotas-seleccionar-todas">
            <input
              type="checkbox"
              checked={
                mascotasFiltradas.length > 0 &&
                mascotasFiltradas.every((mascota) =>
                  seleccionadas.includes(mascota.mascota_id)
                )
              }
              onChange={(event) =>
                seleccionarTodas(event.target.checked)
              }
              disabled={
                eliminandoVarias ||
                mascotasFiltradas.length === 0
              }
            />

            Seleccionar todas
          </label>

          <span className="mascotas-seleccion-contador">
            {seleccionadas.length} de {mascotasVisibles.length} seleccionadas
          </span>

          <button
            type="button"
            className="btn-danger mascotas-eliminar-multiple"
            onClick={handleEliminarSeleccionadas}
            disabled={
              seleccionadas.length === 0 ||
              eliminandoVarias
            }
          >
            {eliminandoVarias
              ? "Eliminando..."
              : `Eliminar seleccionadas (${seleccionadas.length})`}
          </button>

        </div>
        )}
    </div>
      {!puedeGestionar && session && (
        <p className="mascotas-access-note">
          La gestión de mascotas está disponible únicamente para el personal interno autorizado.
        </p>
      )}

      {puedeGestionar && formVisible && (
        <MascotaFormulario
          key={mascotaEnEdicion?.mascota_id ?? "nueva-mascota"}
          mascotaEnEdicion={mascotaEnEdicion}
          onSubmit={handleSubmit}
          formRef={formRef}
          saving={saving}
          formError={formError}
          successMessage={successMessage}
        />
      )}

      <div className="mascotas-filtros">

        <input
          type="search"
          aria-label="Buscar mascota por nombre"
          placeholder="Buscar mascota por nombre..."
          value={busqueda}
          maxLength={100}
          onChange={(event) => {
            setBusqueda(event.target.value);
            setSeleccionadas([]);
          }}
        />

        <select
          aria-label="Filtrar mascotas por especie"
          value={filtroEspecie}
          onChange={(event) => {
            setFiltroEspecie(event.target.value);
            setSeleccionadas([]);
          }}
        >
          <option value="Todas">Todas las mascotas</option>
          <option value="Perro">Perros</option>
          <option value="Gato">Gatos</option>
        </select>

      </div>

      <div className="mascotas-grid">
        {mascotasFiltradas.map((mascota) => (
          <MascotaCard
            key={mascota.mascota_id}
            mascota={mascota}
            puedeGestionar={puedeGestionar}
            onEditar={handleEditar}
            onEliminar={handleEliminar}
            ocupado={eliminandoVarias || mascotaOcupadaId === mascota.mascota_id}
            modoSeleccion={modoSeleccion}
            seleccionada={seleccionadas.includes(mascota.mascota_id)}
            onSeleccionar={alternarSeleccion}
          />
        ))}
      </div>
      {mascotasVisibles.length > 0 && mascotasFiltradas.length === 0 && (
          <p className="mascotas-sin-resultados" role="status">
            No se encontraron mascotas que coincidan con tu búsqueda.
          </p>
      )}
      {actionError && <p className="form-message form-error mascotas-mensaje-accion" role="alert">{actionError}</p>}
      {actionMessage && <p className="form-message form-success mascotas-mensaje-accion" role="status">{actionMessage}</p>}
      {mascotasVisibles.length === 0 && (
        <p>
          {puedeGestionar ? "Aún no hay mascotas registradas." : "Actualmente no hay mascotas disponibles para adopción."}
        </p>)
      }
    </div>
  );
};

export default NuestrasMascotas;