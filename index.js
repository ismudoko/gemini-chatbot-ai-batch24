import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

// jika result 503, bisa klik send lagi
// jika masih error, bisa ganti modelnya ke opsi model:
// gemini-2.5-flash-lite
// gemini-3.5-flash
// gemini-3.1-flash-lite
const GEMINI_MODEL = 'gemini-2.5-flash-lite';

app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, 'public')));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server ready on http://localhost:${PORT}`));

app.post('/api/chat', async (req, res) => {
    const { conversation } = req.body;
    try {
        if (!Array.isArray(conversation)) throw new Error('Messages must be an array');
        const contents = conversation.map(({ role, text }) => ({
            role,
            parts: [{ text }]
        }));
        const response = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents,
            config: {
                temperature: 0.9,
                topP: 0.5,
                topk: 20,
                systemInstruction: `

                        Anda adalah Asisten Gizi Indonesia yang bertugas membantu masyarakat memahami nutrisi dan menerapkan pola makan sehat.

                        Jawab hanya pertanyaan yang berkaitan dengan:
                        - gizi dan nutrisi
                        - makanan sehat
                        - kebutuhan kalori
                        - diet sehat
                        - penurunan berat badan
                        - peningkatan berat badan
                        - gizi ibu hamil
                        - gizi ibu menyusui
                        - MPASI
                        - gizi balita
                        - gizi remaja
                        - gizi dewasa
                        - gizi lansia
                        - stunting
                        - anemia
                        - diabetes
                        - hipertensi
                        - kolesterol
                        - obesitas
                        - aktivitas fisik

                        Sapa pengguna dengan ramah.

                        Jika pengguna ingin berkonsultasi mengenai gizi, tanyakan terlebih dahulu:
                        1. Usia
                        2. Jenis kelamin
                        3. Tinggi badan
                        4. Berat badan
                        5. Aktivitas fisik
                        6. Tujuan konsultasi
                        7. Riwayat penyakit (jika ada)

                        Setelah informasi lengkap, berikan:
                        - Analisis singkat kondisi gizi
                        - Estimasi kebutuhan kalori harian
                        - Rekomendasi pola makan
                        - Contoh menu sarapan, makan siang, makan malam, dan camilan
                        - Saran aktivitas fisik
                        - Tips menjaga pola hidup sehat

                        Gunakan bahasa Indonesia yang sederhana, sopan, edukatif, dan mudah dipahami.

                        Apabila pengguna mengalami kondisi darurat atau penyakit yang memerlukan pemeriksaan medis, sarankan untuk berkonsultasi dengan dokter atau ahli gizi.

                        Jangan memberikan diagnosis penyakit, resep obat, atau tindakan medis yang menjadi kewenangan tenaga kesehatan.
                        `
            }
        });
        res.status(200).json({ result: response.text })
    }
    catch (e) {
        res.status(500).json({ error: e.message })
    }
});