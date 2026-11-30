# Hogar de Mascotas (ISWN)

Sistema web de gestión integral para un refugio de animales, desarrollado como proyecto de la asignatura **Ingeniería de Software** (Universidad del Bío-Bío).

Permite administrar fichas de mascotas, procesos y seguimientos de adopción, atención médico-veterinaria, vacunas y calendario sanitario, donaciones y apadrinamientos, inventario de insumos, eventos comunitarios y postulaciones de voluntarios con control de acceso por roles (`Admin`, `Voluntario`, `Veterinario` y `Usuario`).

---

## Tecnologías principales

- **Backend:** Node.js (ES Modules), Express.js, TypeORM, PostgreSQL, Joi, Passport JWT, bcrypt, Multer, Nodemailer, jsPDF.
- **Frontend:** React, Vite, Tailwind CSS, React Router, Axios, js-cookie, lucide-react, jsPDF.
- **Despliegue en servidor:** Ubuntu Linux + PM2.

---

## Estructura del repositorio

```text
ISWN/
├── backend/       # API REST (Express + TypeORM + PostgreSQL)
├── frontend/      # Aplicación web (React + Vite + Tailwind CSS)
└── README.md
```

---

## 1. Requisitos previos

Antes de instalar el proyecto, asegúrate de tener instalados:

- **Git:** para clonar el repositorio.
- **Node.js (v18 o superior) y npm:** incluye el gestor de paquetes `npm`.
- **PostgreSQL (v14 o superior):** motor de base de datos relacional.
- **PM2** *(solo para despliegue en servidor)*: `npm install -g pm2`.

---

## 2. Clonar el repositorio e instalar dependencias

1. Clona el repositorio y entra a la carpeta del proyecto:

```bash
git clone <URL_DEL_REPOSITORIO>
cd ISWN
```

2. Instala las dependencias del **backend**:

```bash
cd backend
npm i
```

3. Instala las dependencias del **frontend**:

```bash
cd ../frontend
npm i
```

---

## 3. Preparar la base de datos en PostgreSQL

1. Inicia el servicio de PostgreSQL y crea una base de datos vacía (por ejemplo, `hogar_mascotas`) usando `psql` o pgAdmin:

```sql
CREATE DATABASE hogar_mascotas;
```

2. Al iniciar el backend por primera vez, TypeORM creará automáticamente las tablas y verificará los usuarios iniciales del sistema.

---

## 4. Ejecución en versión local (desarrollo)

### 4.1 Configurar `backend/.env`

Crea un archivo `.env` dentro de `backend/` con tus credenciales locales:

```env
HOST=localhost
PORT=3000

DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=<tu_password_postgres>
DB_DATABASE=hogar_mascotas

ACCESS_TOKEN_SECRET=<clave_secreta_jwt>

# Opcional: envío de correos con Nodemailer (boletas y avisos de eventos)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=<tu_correo@gmail.com>
SMTP_PASS=<clave_de_aplicacion_smtp>
SMTP_FROM="Hogar de Mascotas <tu_correo@gmail.com>"
```

### 4.2 Levantar Backend y Frontend en local

Abre **dos terminales** en la carpeta `ISWN/`:

**Terminal 1 (Backend):**
```bash
cd backend
npm run dev
```
La API quedará disponible en `http://localhost:3000/api`.

**Terminal 2 (Frontend):**
```bash
cd frontend
npm run dev
```
La aplicación web quedará disponible en `http://localhost:5173`.

---

## 5. Despliegue en versión servidor (Ubuntu + PM2)

Esta configuración corresponde al despliegue en el servidor universitario (`146.83.198.35`), donde el backend se expone en el puerto `:1555` (puerto interno `:80`) y el frontend en el puerto `:1556` (puerto interno `:443`).

### 5.1 Configurar variables de entorno en el servidor

**En `backend/.env`:**
```env
HOST=146.83.198.35
PORT=80

DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=<usuario_bd>
DB_PASSWORD=<password_bd>
DB_DATABASE=<nombre_bd>

ACCESS_TOKEN_SECRET=<clave_secreta_jwt>

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=<correo_smtp>
SMTP_PASS=<password_smtp>
```

**En `frontend/.env`:**
```env
VITE_BASE_URL=http://146.83.198.35:1555/api
```

### 5.2 Verificar `frontend/vite.config.js`

Asegúrate de que el bloque `preview` esté definido en la raíz de la configuración:

```js
preview: {
  host: true,
  port: 443,
  allowedHosts: true,
},
```

### 5.3 Compilar y levantar servicios con PM2

1. **Levantar el Backend:**
```bash
cd backend
npm i
pm2 start src/index.js
```

2. **Compilar y levantar el Frontend:**
```bash
cd ../frontend
npm i
npm run build
pm2 start npm -- run preview
```

### 5.4 Comandos útiles de PM2

```bash
pm2 status              # Ver estado de backend y frontend
pm2 logs                # Revisar últimos logs de salida y error
pm2 restart all         # Reiniciar todos los procesos
pm2 save                # Guardar la lista actual de procesos
pm2 flush               # Limpia los logs de los procesos
```

### 5.5 Acceso al sistema desplegado

- **Frontend:** `http://146.83.198.35:1556`
- **Backend API:** `http://146.83.198.35:1555/api`
- Si accedes desde fuera de la red de la Universidad del Bío-Bío, debes conectarte primero a la **VPN institucional**.
