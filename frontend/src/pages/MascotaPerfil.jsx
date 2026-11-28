
import { useEffect, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { getMascota, getMascotaInterna } from '../services/mascota.service';
import SolicitudAdopcionForm from '../components/SolicitudAdopcionForm';
import HistorialMascota from '../components/HistorialMascota';
import { PawPrint, House, Pencil } from 'lucide-react';
import '../styles/mascotas.css';
import Modal from '../components/eventos/Modal.jsx';
import MascotaFormulario, { obtenerDatosFormularioMascota } from '../components/MascotaFormulario.jsx';
import { actualizarMascota } from '../services/mascota.service.js';

const DEFAULT_PLACEHOLDER = '/placeholder-mascota.svg';

const MascotaPerfil = () => {
  const { id } = useParams();
  const { session } = useOutletContext();
  const puedeVerInterno =
    session?.user?.activo === true &&
    ["Admin", "Voluntario", "Veterinario"].includes(
      session?.user?.rol
    );

  const puedeAdoptar = session?.user?.rol === 'Usuario';
  const [mascota, setMascota] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [solicitudEnviada, setSolicitudEnviada] = useState(false);
  const [editando, setEditando] = useState(false);
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);
  const [errorEdicion, setErrorEdicion] = useState("");
  const [mensajeEdicion, setMensajeEdicion] = useState("");

  useEffect(() => {
    let vigente = true;

    async function cargarMascota() {
      setLoading(true);
      setError("");
      setMascota(null);

      try {
        const datos = puedeVerInterno
          ? await getMascotaInterna(id, session.token)
          : await getMascota(id);

        if (vigente) {
          setMascota(datos);
        }
      } catch (errorCarga) {
        if (vigente) {
          setError(errorCarga.message);
        }
      } finally {
        if (vigente) {
          setLoading(false);
        }
      }
    }

    cargarMascota();

    return () => {
      vigente = false;
    };
  }, [id, puedeVerInterno, session?.token]);

  async function guardarCambiosPerfil(event) {
    event.preventDefault();

    if (!puedeVerInterno || guardandoEdicion || !mascota) return;

    setGuardandoEdicion(true);
    setErrorEdicion("");
    setMensajeEdicion("");

    try {
      const datos = obtenerDatosFormularioMascota(
        event.currentTarget,
        mascota
      );

      const mascotaActualizada = await actualizarMascota(
        mascota.mascota_id,
        datos,
        session.token
      );

      if (!mascotaActualizada?.mascota_id) {
        throw new Error(
          "No se recibió correctamente la mascota actualizada."
        );
      }

      setMascota(mascotaActualizada);
      setEditando(false);

      setMensajeEdicion(
        "Los datos de la mascota se actualizaron correctamente."
      );
    } catch (error) {
      setErrorEdicion(
        error.cause?.response?.data?.message ||
        error.message ||
        "No se pudieron guardar los cambios."
      );
    } finally {
      setGuardandoEdicion(false);
    }
  }

  if (loading) {
    return <p className="container mascota-feedback">Cargando perfil...</p>;
  }

  if (error) {
    return (
      <section className="container mascota-feedback">
        <p role="alert">{error}</p>
        <Link className="mascota-perfil-back" to="/mascotas">
          <span aria-hidden="true">←</span> Volver a las mascotas
        </Link>
      </section>
    );
  }

  if (!mascota) return null;
  
  if (!puedeVerInterno && mascota.mascota_estado !== "En Refugio") {
    return (
      <p className="container mascota-feedback" role="alert">
        Esta mascota no está disponible para consulta pública.
      </p>
    );
  }

  const estadoClass = `estado-${mascota.mascota_estado
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll(' ', '-')
    .toLowerCase()}`;

  return (
    <section className="container mascota-perfil">
      <Link className="mascota-perfil-back" to="/mascotas">
        <span aria-hidden="true">←</span> Volver a las mascotas
      </Link>
      {mensajeEdicion && (
        <p className="form-message form-success" role="status">
          {mensajeEdicion}
        </p>
      )}

      <div className="mascota-perfil-main">
        <div className="mascota-perfil-image">
          <img
            src={mascota.mascota_fotoURL || DEFAULT_PLACEHOLDER}
            alt={mascota.mascota_nombreCompleto}
            onError={(e) => {
              if (
                e.currentTarget.src !==
                window.location.origin + DEFAULT_PLACEHOLDER
              ) {
                e.currentTarget.src = DEFAULT_PLACEHOLDER;
              }
            }}
          />
        </div>

        <div className="mascota-perfil-info">
          <div className="mascota-perfil-cabecera">
            <div>
              <p className="mascota-perfil-eyebrow">Perfil de mascota</p>
              <h1>{mascota.mascota_nombreCompleto}</h1>
            </div>
            {puedeVerInterno && (
              <button type="button" className="mascota-perfil-editar" onClick={() => {
                setErrorEdicion("");
                setMensajeEdicion("");
                setEditando(true);
                }}
              >
                <Pencil size={17} aria-hidden="true" /> Editar
              </button>
            )}
        </div>
          
          <span className={`mascota-card-estado ${estadoClass}`}>
            {mascota.mascota_estado}
          </span>
          {mascota.mascota_estado === 'En Refugio' && !solicitudEnviada && (
            puedeAdoptar ? (
              <button
                className="mascota-adoptar-button mascota-perfil-adoptar"
                type="button"
                onClick={() => setMostrarFormulario(true)}
              >
                Adoptar
              </button>
            ) : !session ? (
              <p className="mascota-card-login-hint">Inicia sesión para solicitar la adopción</p>
            ) : null
          )}

          <dl className="mascota-perfil-datos">
            <div>
              <dt>Especie</dt>
              <dd>{mascota.mascota_especie}</dd>
            </div>

            <div>
              <dt>Edad</dt>
              <dd>
                {mascota.mascota_edad}{' '}
                {mascota.mascota_edad === 1 ? 'año' : 'años'}
              </dd>
            </div>

            <div>
              <dt>Peso</dt>
              <dd>{mascota.mascota_peso} kg</dd>
            </div>

            <div>
              <dt>Sexo</dt>
              <dd>{mascota.mascota_sexo}</dd>
            </div>
          </dl>

          {puedeVerInterno && mascota.mascota_viaIngreso && (
            <div className="mascota-perfil-interno">
              <h2>Información interna</h2>

              <dl className="mascota-perfil-datos">
                <div>
                  <dt>Vía de ingreso</dt>
                  <dd>{mascota.mascota_viaIngreso}</dd>
                </div>

                <div className="mascota-perfil-wide">
                  <dt>Antecedentes previos</dt>
                  <dd>
                    {mascota.mascota_antecedentesPrevios ||
                      'Sin antecedentes registrados.'}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      </div>
      <section className="mascota-perfil-publico" aria-labelledby="mascota-conocer-titulo">
        <h2 id="mascota-conocer-titulo">
          Conoce a {mascota.mascota_nombreCompleto}
        </h2>
        <div className="mascota-perfil-publico-grid">

          <article>
            <h3><PawPrint aria-hidden="true" />Comportamiento</h3>
            <p>
              {mascota.mascota_comportamiento?.trim() ||
                "Aún no se ha registrado información sobre su comportamiento."}
            </p>
          </article>

          <article>
            <h3><House aria-hidden="true" />Hogar ideal</h3>
            <p>
              {mascota.mascota_hogarIdeal?.trim() ||
                "Aún no se han registrado recomendaciones para su hogar."}
            </p>
          </article>
        </div>
      </section>

      {puedeVerInterno && (
        <HistorialMascota
          mascotaId={mascota.mascota_id}
          estadoActual={mascota.mascota_estado}
          onEstadoCambiado={(actualizada) =>
            setMascota((anterior) => ({
              ...anterior,
              mascota_estado: actualizada.mascota_estado,
            }))
          }
        />
      )}

      {mostrarFormulario && (
        <SolicitudAdopcionForm
          mascota={mascota}
          onClose={() => setMostrarFormulario(false)}
          onSuccess={() => {
            setMostrarFormulario(false);
            setSolicitudEnviada(true);
          }}
        />
      )}

      {puedeVerInterno && editando && (
        <Modal
          titulo={`Editar a ${mascota.mascota_nombreCompleto}`}
          onClose={() => setEditando(false)}
          bloqueado={guardandoEdicion}
          ancho="modal-editar-mascota"
        >
          <MascotaFormulario
            key={mascota.mascota_id}
            mascotaEnEdicion={mascota}
            onSubmit={guardarCambiosPerfil}
            saving={guardandoEdicion}
            formError={errorEdicion}
            mostrarEncabezado={false}
          />
        </Modal>
      )}
    </section>
  );
};

export default MascotaPerfil;
