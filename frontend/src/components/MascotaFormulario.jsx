import { useState } from "react";

export function obtenerDatosFormularioMascota(form, original = null) {
  const datos = new FormData(form);

  return {
    mascota_nombreCompleto: datos.get("mascota_nombreCompleto"),
    mascota_especie: datos.get("mascota_especie"),
    mascota_edad: Number(datos.get("mascota_edad")),
    mascota_edadUnidad: datos.get("mascota_edadUnidad"),
    mascota_peso: Number(datos.get("mascota_peso")),
    mascota_sexo: datos.get("mascota_sexo"),
    mascota_viaIngreso: datos.get("mascota_viaIngreso"),
    mascota_estado:
      original?.mascota_estado ?? datos.get("mascota_estado"),
    mascota_fotoURL: datos.get("mascota_fotoURL"),
    mascota_antecedentesPrevios:
      datos.get("mascota_antecedentesPrevios"),
    mascota_comportamiento:
      datos.get("mascota_comportamiento"),
    mascota_hogarIdeal:
      datos.get("mascota_hogarIdeal"),
  };
}



export default function MascotaFormulario({
  mascotaEnEdicion = null,
  onSubmit,
  formRef = null,
  saving = false,
  formError = "",
  successMessage = "",
  mostrarEncabezado = true,
}) {

  const [unidadEdad, setUnidadEdad] = useState(
    mascotaEnEdicion?.mascota_edadUnidad ?? "anios"
  );
  const limitesEdad = {
    dias: { min: 0, max: 365 },
    semanas: { min: 1, max: 52 },
    meses: { min: 1, max: 11 },
    anios: { min: 0, max: 120 },
  };
  const limiteSeleccionado = limitesEdad[unidadEdad] ?? limitesEdad.anios;
  return (
    <form   
      key={mascotaEnEdicion?.mascota_id ?? "nueva-mascota"}
      ref={formRef}
      className="mascota-form"
      onSubmit={onSubmit}
    >

        {mostrarEncabezado && (
            <div className="mascota-form-header">
                <h2>
                {mascotaEnEdicion
                    ? "Editar mascota"
                    : "Registrar nueva mascota"}
                </h2>

                <p>
                Completa la información de la mascota para
                mantener actualizado su registro en el refugio.
                </p>
            </div>
        )}

        {/* Campos del formulario */}
        <div className="mascota-form-grid">

        <label>
            Nombre
            <input
            name="mascota_nombreCompleto"
            type="text"
            placeholder="Ej: Rocky"
            maxLength={100}
            minLength={3}
            pattern="(?=(?:[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]*[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]){3,})(?=(?:\D*\d){0,2}\D*$)[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\d\s]{3,}"
            title="El nombre debe tener al menos 3 letras y solo puede contener letras y espacios."
            defaultValue={
                mascotaEnEdicion?.mascota_nombreCompleto ?? ""
            }
            required
            />
        </label>

        <label>
            Especie
            <select
            name="mascota_especie"
            defaultValue={
                mascotaEnEdicion?.mascota_especie ?? ""
            }
            required
            >
            <option value="" disabled>
                Seleccione una especie
            </option>
            <option value="Perro">Perro</option>
            <option value="Gato">Gato</option>
            </select>
        </label>
        <div className="mascota-form-edad">
          <label htmlFor="mascota-edad-valor">
            Edad de la mascota 
          </label>

          <div className="mascota-edad-controles">
            <input
              id="mascota-edad-valor"
              name="mascota_edad"
              type="number"
              step="1"
              min={limiteSeleccionado.min}
              max={limiteSeleccionado.max}
              placeholder="Ej: 3"
              defaultValue={
                  mascotaEnEdicion?.mascota_edad ?? ""
              }
              required
            />

            <select
              name="mascota_edadUnidad"
              aria-label="Unidad de edad"
              value={unidadEdad}
              onChange={(event) =>
                  setUnidadEdad(event.target.value)
              }
              required
            >
              <option value="dias">Días</option>
              <option value="semanas">Semanas</option>
              <option value="meses">Meses</option>
              <option value="anios">Años</option>
            </select>
          </div>
        </div>

        <label>
            Peso (kg)
            <input
            name="mascota_peso"
            type="number"
            min="0.01"
            step="any"
            placeholder="Ej: 12.5"
            defaultValue={
                mascotaEnEdicion?.mascota_peso ?? ""
            }
            required
            />
        </label>

        <label>
            Sexo
            <select
            name="mascota_sexo"
            defaultValue={
                mascotaEnEdicion?.mascota_sexo ?? ""
            }
            required
            >
            <option value="" disabled>
                Seleccione el sexo
            </option>
            <option value="Hembra">Hembra</option>
            <option value="Macho">Macho</option>
            </select>
        </label>

        <label>
            Vía de ingreso
            <select
            name="mascota_viaIngreso"
            defaultValue={
                mascotaEnEdicion?.mascota_viaIngreso ?? ""
            }
            required
            >
            <option value="" disabled>
                Seleccione una vía de ingreso
            </option>
            <option value="Entrega voluntaria">
                Entrega voluntaria
            </option>
            <option value="Decomiso municipal">
                Decomiso municipal
            </option>
            <option value="Traslado">Traslado</option>
            <option value="Hallazgo en vía pública">
                Hallazgo en vía pública
            </option>
            </select>
        </label>

        <label>
            Estado
            <select
            name="mascota_estado"
            defaultValue={mascotaEnEdicion?.mascota_estado ?? ""}
            disabled={Boolean(mascotaEnEdicion)}
            required={!mascotaEnEdicion}
            >
            <option value="" disabled>
                Seleccione un estado
            </option>
            <option value="En Refugio">En Refugio</option>
            <option value="En Tratamiento">
                En Tratamiento
            </option>
            <option value="En Cuarentena">
                En Cuarentena
            </option>
            <option value="En Observación">
                En Observación
            </option>
            <option value="Adoptada">Adoptada</option>
            </select>
        </label>

        <label>
            URL de foto (opcional)
            <input
            name="mascota_fotoURL"
            type="url"
            placeholder="https://ejemplo.com/foto.jpg"
            maxLength="512"
            defaultValue={
                mascotaEnEdicion?.mascota_fotoURL ?? ""
            }
            />
        </label>

        
        <label className="mascota-form-wide">
            Comportamiento (visible al público)

            <textarea
            name="mascota_comportamiento"
            maxLength={500}
            rows={3}
            placeholder="Ej.: Es cariñoso, tranquilo, juguetón o tímido. Indica cómo se relaciona con las personas y otros animales."
            defaultValue={
                mascotaEnEdicion?.mascota_comportamiento ?? ""
            }
            />
        </label>

        <label className="mascota-form-wide">
            Hogar ideal (visible al público)

            <textarea
            name="mascota_hogarIdeal"
            maxLength={500}
            rows={3}
            placeholder="Ej.: Se recomienda un hogar tranquilo, con paseos diarios o compañía frecuente. Menciona necesidades conocidas de convivencia."
            defaultValue={
                mascotaEnEdicion?.mascota_hogarIdeal ?? ""
            }
            />
        </label>



        <label className="mascota-form-wide">
            Antecedentes previos

            <small className="mascota-form-ayuda">
            Indica si la mascota está comiendo con normalidad,
            si presenta heridas, si tuvo alguna operación reciente
            o si necesita tratamientos, controles o intervenciones.
            Esta información es solo para el personal interno.
            </small>

            <textarea
            name="mascota_antecedentesPrevios"
            maxLength={512}
            rows={4}
            placeholder="Ej.: Se alimenta normalmente. Presenta una herida en la pata posterior y requiere curaciones. Fue operada recientemente y necesita control veterinario."
            defaultValue={
                mascotaEnEdicion?.mascota_antecedentesPrevios ?? ""
            }
            required
            />
        </label>
        </div>

        {/* Mensajes de resultado */}
        {formError && (
        <p
            className="form-message form-error"
            role="alert"
        >
            {formError}
        </p>
        )}

        {successMessage && (
        <p
            className="form-message form-success"
            role="status"
        >
            {successMessage}
        </p>
        )}

        {/* Botón principal */}
        <button
            className="boton boton-primario mascota-form-submit"
            type="submit"
            disabled={saving}
        >
            {saving
                ? "Guardando..."
                : mascotaEnEdicion
                    ? "Guardar cambios"
                    : "Guardar mascota"}
        </button>
    </form>
  );
}



