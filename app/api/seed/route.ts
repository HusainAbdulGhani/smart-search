import { NextResponse } from 'next/server';
import { supabase } from '../../lib/supabaseClient';
import { HfInference } from '@huggingface/inference';

// Inisialisasi AI menggunakan token dari .env.local
const hf = new HfInference(process.env.HUGGINGFACE_API_KEY);

// Data dummy yang akan kita masukkan
const dummyProducts = [
  {
    name: "Sepatu Lari X-Treme",
    description: "Sepatu lari super ringan dengan bantalan empuk, cocok untuk aspal dan jalanan kota. Sirkulasi udara sangat baik untuk kaki berkeringat.",
    category: "Sepatu",
    price: 450000
  },
  {
    name: "Jaket Gunung Waterproof",
    description: "Jaket tebal anti air dan anti angin, dirancang khusus untuk pendakian gunung di cuaca ekstrim dan suhu dingin.",
    category: "Pakaian",
    price: 350000
  },
  {
    name: "Tas Ransel Kuliah",
    description: "Tas punggung kasual untuk mahasiswa. Terdapat kompartemen khusus laptop 15 inch yang tebal dan aman dari benturan.",
    category: "Aksesoris",
    price: 250000
  }
];

export async function GET() {
  try {
    let successCount = 0;

    for (const product of dummyProducts) {
      // 1. Gabungkan nama dan deskripsi untuk dibaca AI
      const textToEmbed = `${product.name}. ${product.description}`;

      // 2. Minta AI (HuggingFace) mengubah teks jadi vektor
      const output = await hf.featureExtraction({
        model: 'sentence-transformers/all-MiniLM-L6-v2', // Model standar industri yg ringan
        inputs: textToEmbed,
      });

      // output adalah array angka (vektor)
      const embeddingArray = output as number[];

      // 3. Simpan data + vektornya ke Supabase
      const { error } = await supabase.from('products').insert({
        name: product.name,
        description: product.description,
        category: product.category,
        price: product.price,
        embedding: embeddingArray
      });

      if (error) throw error;
      successCount++;
    }

    return NextResponse.json({ 
      message: `Sukses! ${successCount} produk berhasil di-vector-kan dan masuk ke Supabase.` 
    });

  } catch (error) {
    console.error("Error saat seeding:", error);
    return NextResponse.json({ error: "Gagal memasukkan data" }, { status: 500 });
  }
}