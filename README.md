# Music & Lyrics Manager Cloud

Versión en la nube del gestor de música y letras. Tu biblioteca vive en **Google Drive**:
al iniciar sesión con Google, la app crea (o reutiliza) la carpeta `Music Lyrics Manager/` y
reconstruye el catálogo cada vez que entras.

## Estructura en Drive

```
Music Lyrics Manager/
  mi-cancion/
    song.json      ← metadatos (título, artista, fechas)
    song.mp3       ← audio (o song.wav, etc.)
    lyrics.txt     ← letra (opcional)
```

## Requisitos

- Node.js 18.18+
- Cuenta de Google
- Proyecto en [Google Cloud Console](https://console.cloud.google.com/)

## Configurar Google OAuth

1. Crea un proyecto en Google Cloud Console.
2. Activa la **Google Drive API**.
3. En **Credentials** → **Create credentials** → **OAuth client ID**:
   - Tipo: **Web application**
   - Authorized redirect URIs: `http://localhost:3000/api/auth/callback/google`
4. Copia Client ID y Client Secret.

## Variables de entorno

Copia `.env.example` a `.env`:

```bash
AUTH_SECRET=openssl rand -base64 32
AUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
```

## Desarrollo

```bash
npm install
npm run dev
# http://localhost:3000
```

## Flujo de uso

1. **Iniciar sesión con Google** (permiso para crear archivos en Drive).
2. La app crea la carpeta `Music Lyrics Manager` si no existe.
3. **Sube canciones** desde la interfaz → cada una va a su subcarpeta con `song.json` + audio.
4. **Añade letras** (búsqueda LRCLib o texto manual) → se guarda `lyrics.txt`.
5. Al volver a entrar, el catálogo se reconstruye leyendo esas carpetas.

## Diferencias con la versión local

| Local (`music-lyrics-manager`) | Cloud (este proyecto) |
|-------------------------------|------------------------|
| Archivos en disco (`MUSIC_DIR`) | Google Drive |
| Sin login | Google OAuth |
| Letras en PDF | Letras en `lyrics.txt` |

## Seguridad

- Scope `drive.file`: solo archivos creados por esta app.
- No expongas la app públicamente sin revisar políticas de OAuth y dominios autorizados.
