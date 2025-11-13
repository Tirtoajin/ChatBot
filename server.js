require("dns").setDefaultResultOrder("ipv4first");
require("dotenv").config();
const express = require("express");
const multer = require("multer");
const fs = require("fs");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();
const upload = multer({ dest: "uploads/" });
const PORT = process.env.PORT || 8080;

if (!process.env.GOOGLE_API_KEY) {
  console.error("Error API Key belum diatur.");
  process.exit(1);
}

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

app.use(express.static("public"));
app.use(express.json());

app.post("/chat", upload.single("image"), async (req, res) => {
  try {
    const prompt = req.body.message || "Jelaskan gambar ini";
    const file = req.file;

    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Transfer-Encoding", "chunked");

    let imagePart = null;

    if (file) {
      const fileData = fs.readFileSync(file.path);
      imagePart = {
        inlineData: {
          data: fileData.toString("base64"),
          mimeType: file.mimetype,
        },
      };
      fs.unlinkSync(file.path);
    }

    const parts = imagePart ? [prompt, imagePart] : [prompt];

    const resultStream = await model.generateContentStream(parts);

    for await (const chunk of resultStream.stream) {
      const chunkText = chunk.text();
      res.write(chunkText);
    }

    res.end();
  } catch (error) {
    console.error("Error:", error);
    res.write("\nMaaf, server bermasalah");
    res.end();
  }
});

app.listen(PORT, () => {
  console.log(`Berjalan di : http://localhost:${PORT}`);
});
