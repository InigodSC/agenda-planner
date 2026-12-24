# Agenda Planner

Planificador diario en una rueda de 24 horas. HTML, CSS y JavaScript sin compilar, anime.js para las
animaciones, Firestore para sincronizar y Python solo para verlo en tu ordenador.

## Verlo ahora

Haz doble clic en `abrir.bat` (o ejecuta `py servidor.py`). Se abre <http://localhost:8000/?demo>.

El modo demo trae datos de ejemplo y guarda solo en ese navegador. No necesita Firebase, Node ni Java.

- Pruebas: <http://localhost:8000/tests/>
- En el móvil, con la misma wifi: `py servidor.py --red` y abre la dirección que muestra.

## Árbol

```
index.html  config.js  sw.js  manifest.webmanifest
servidor.py  abrir.bat  firestore.rules
css/estilos.css  css/cristal.css
js/principal.js     acceso y clave
js/dominio/         lógica: solapes, medianoche, copia, importación
js/datos/           Firestore, demo y almacenamiento
js/ui/              rueda, calendario, diálogos
vendor/             anime.js y Firebase (copiados, sin CDN)
tests/              pruebas que se ejecutan en el navegador
icons/  .github/workflows/pages.yml
```

No uses `index.html` con doble clic: los navegadores no cargan módulos desde un archivo, hace falta el servidor.

## Publicarlo con sincronización

### 1. Firebase

1. En <https://console.firebase.google.com> crea un proyecto (plan **Spark**, sin Analytics).
2. **Databases & Storage → Firestore → Create database**: edición **Standard**, base `(default)`, modo producción.
3. En la configuración del proyecto añade una **app web** y copia `apiKey`, `projectId` y `appId` en `config.js`.

### 2. Clave

```
py -c "import secrets; print(secrets.token_urlsafe(32))"
```

Guárdala en un gestor de contraseñas. No la escribas en ningún archivo.

### 3. Reglas

En la consola, **Firestore → Reglas**: pega `firestore.rules`, sustituye `CLAVE_LARGA` por tu clave
**solo ahí** y pulsa **Publicar**.

### 4. GitHub Pages

1. Crea un repositorio (público si tu cuenta es gratuita).
2. **Settings → Pages → Source: GitHub Actions**.
3. Sube esta carpeta:

```
git init -b main
git add .
git commit -m "Agenda Planner"
git remote add origin https://github.com/USUARIO/REPOSITORIO.git
git push -u origin main
```

4. Abre `https://USUARIO.github.io/REPOSITORIO/#k=TU_CLAVE`.

### 5. Notion

Escribe `/embed`, pega ese mismo enlace y ajusta el tamaño.
Quien vea la página de Notion verá tu clave.

## Temas

En ⚙️ **Ajustes → Editor de temas** hay 6 temas claros y 6 oscuros, con fondo, acento y botones ajustables. La elección
se sincroniza entre dispositivos. Los bloques con un color de la paleta se adaptan al tema; los colores que
elijas a mano no cambian.

## Uso

Pulsa la fecha para abrir el calendario; allí **Hoy** vuelve al día actual.

Arrastra la zona gris para crear, el sector para mover y los tiradores para redimensionar. Un toque
selecciona y el segundo edita. Los pasos son de 5 minutos; en el editor puedes escribir la hora al minuto.
Teclado: flechas mueven, Mayús + flechas cambian el fin, Supr borra.

Plan Spark: 50.000 lecturas y 20.000 escrituras al día. Exporta una copia de vez en cuando.
