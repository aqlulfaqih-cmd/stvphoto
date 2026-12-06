const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const UPLOAD_ROOT = path.join(__dirname, "uploads");

fs.mkdirSync(UPLOAD_ROOT, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const sessionId = (req.body.session_id || "default_session").replace(/[^a-zA-Z0-9_-]/g, "_");
    const sessionDir = path.join(UPLOAD_ROOT, sessionId);
    fs.mkdirSync(sessionDir, { recursive: true });
    cb(null, sessionDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || ".jpg";
    cb(null, `${file.fieldname}${ext}`);
  }
});

const upload = multer({ storage });

app.use("/files", express.static(UPLOAD_ROOT));

app.post(
  "/api/upload",
  upload.fields([
    { name: "print", maxCount: 1 },
    { name: "original_0", maxCount: 1 },
    { name: "original_1", maxCount: 1 },
    { name: "original_2", maxCount: 1 },
    { name: "original_3", maxCount: 1 },
    { name: "animated", maxCount: 1 }
  ]),
  (req, res) => {
    const sessionId = (req.body.session_id || "").trim();
    if (!sessionId) {
      return res.status(400).json({ ok: false, message: "session_id wajib diisi" });
    }
    return res.status(200).json({
      ok: true,
      session_id: sessionId,
      session_url: `/session/${encodeURIComponent(sessionId)}`
    });
  }
);

app.get("/session/:sessionId", (req, res) => {
  const safeSession = req.params.sessionId.replace(/[^a-zA-Z0-9_-]/g, "_");
  const sessionDir = path.join(UPLOAD_ROOT, safeSession);

  if (!fs.existsSync(sessionDir)) {
    return res.status(404).send("<h2>Sesi foto tidak ditemukan.</h2>");
  }

  const files = fs.readdirSync(sessionDir).filter((f) => /\.(jpg|jpeg|png|mp4|gif|mov|webm)$/i.test(f));
  const cards = files
    .map((file) => {
      const fileUrl = `/files/${encodeURIComponent(safeSession)}/${encodeURIComponent(file)}`;
      const isVideo = /\.(mp4|mov|webm)$/i.test(file);
      const mediaTag = isVideo
        ? `<video src="${fileUrl}" controls autoplay loop muted playsinline style="width:100%;border-radius:8px;display:block;margin-bottom:10px;"></video>`
        : `<img src="${fileUrl}" style="width:100%;border-radius:8px;display:block;margin-bottom:10px;" />`;

      return `
        <div style="background:#1e293b;padding:12px;border-radius:10px;margin-bottom:14px;">
          ${mediaTag}
          <a href="${fileUrl}" download="${file}" style="display:inline-block;background:#2563eb;color:#fff;text-decoration:none;padding:8px 14px;border-radius:6px;font-weight:bold;">
            Unduh (${file})
          </a>
        </div>
      `;
    })
    .join("");

  res.send(`
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>Foto & Animasi Sesi ${safeSession}</title>
    </head>
    <body style="font-family:sans-serif;background:#0f172a;color:#fff;max-width:520px;margin:0 auto;padding:16px;">
      <h2 style="margin-bottom:14px;">Galeri Sesi — ${safeSession}</h2>
      ${cards || "<p>Belum ada file pada sesi ini.</p>"}
    </body>
    </html>
  `);
});

app.listen(PORT, () => {
  console.log(`Server berjalan di port ${PORT}`);
});
