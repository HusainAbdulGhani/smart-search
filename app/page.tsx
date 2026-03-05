"use client"; // Wajib untuk komponen interaktif di Next.js App Router

import { useState } from "react";
import { db } from "./lib/dexieDB";


export default function Home() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  
  // Ini penting untuk data skripsimu nanti: Dari mana datanya berasal?
  const [dataSource, setDataSource] = useState<"Belum Mencari" | "CACHE LOKAL (Instan!)" | "SERVER SUPABASE (Butuh Waktu)">("Belum Mencari");
  const [searchTime, setSearchTime] = useState(0);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsSearching(true);
    const startTime = performance.now(); // Mulai hitung waktu (stopwatch)

    try {
      // 1. CEK CACHE LOKAL DULU (Novelty Skripsimu!)
      // Kita cari di Dexie apakah kata ini sudah pernah dicari sebelumnya
      const cachedData = await db.searchCache.where("query").equalsIgnoreCase(query).first();

      if (cachedData) {
        // SKENARIO A: CACHE HIT (Data ditemukan di lokal)
        setResults(cachedData.results);
        setDataSource("CACHE LOKAL (Instan!)");
        
        const endTime = performance.now();
        setSearchTime(endTime - startTime);
        setIsSearching(false);
        return; // Hentikan fungsi di sini, jangan panggil server!
      }

      // 2. JIKA TIDAK ADA DI CACHE, PANGGIL SERVER (Supabase & AI)
      setDataSource("SERVER SUPABASE (Butuh Waktu)");
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });

      if (!response.ok) throw new Error("Gagal mengambil data dari server");
      
      const data = await response.json();
      setResults(data.results);

      // 3. SIMPAN HASILNYA KE CACHE LOKAL UNTUK PENCARIAN BERIKUTNYA
      await db.searchCache.add({
        query: data.query,
        embedding: data.embedding,
        results: data.results,
        createdAt: Date.now()
      });

      const endTime = performance.now();
      setSearchTime(endTime - startTime);

    } catch (error) {
      console.error(error);
      alert("Terjadi kesalahan saat mencari.");
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-100 flex flex-col items-center py-12 px-4">
      <div className="w-full max-w-3xl bg-white rounded-2xl shadow-xl p-8">
        <h1 className="text-3xl font-extrabold text-center text-blue-600 mb-2">
          Smart Search AI
        </h1>
        <p className="text-center text-gray-500 mb-8 font-medium">
          Demonstrasi Client-Side Vector Caching
        </p>

        {/* Form Pencarian */}
        <form onSubmit={handleSearch} className="flex gap-3 mb-6">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari sesuatu... (contoh: jaket buat naik gunung)"
            className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black"
          />
          <button
            type="submit"
            disabled={isSearching}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors disabled:bg-blue-300"
          >
            {isSearching ? "Mencari..." : "Cari"}
          </button>
        </form>

        {/* Papan Informasi Metrik (Untuk Data Skripsi) */}
        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 mb-6 flex justify-between text-sm">
          <div>
            <span className="text-gray-500">Sumber Data: </span>
            <span className={`font-bold ${dataSource.includes("CACHE") ? "text-green-600" : dataSource.includes("SERVER") ? "text-orange-600" : "text-gray-700"}`}>
              {dataSource}
            </span>
          </div>
          <div>
            <span className="text-gray-500">Waktu Proses: </span>
            <span className="font-bold text-gray-800">{searchTime.toFixed(2)} ms</span>
          </div>
        </div>

        {/* Daftar Hasil Produk */}
        <div className="space-y-4">
          {results.length === 0 && dataSource !== "Belum Mencari" && !isSearching ? (
            <p className="text-center text-gray-500 py-8">Aduh, barangnya tidak ditemukan.</p>
          ) : (
            results.map((item) => (
              <div key={item.id} className="border border-gray-100 p-5 rounded-xl hover:shadow-md transition-shadow bg-white">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-xl font-bold text-gray-800">{item.name}</h3>
                  <span className="bg-blue-100 text-blue-800 text-xs px-3 py-1 rounded-full font-semibold">
                    {item.category}
                  </span>
                </div>
                <p className="text-gray-600 text-sm mb-3">{item.description}</p>
                <div className="flex justify-between items-center">
                  <p className="font-bold text-green-600">Rp {item.price.toLocaleString("id-ID")}</p>
                  <p className="text-xs text-gray-400">Skor Kemiripan: {(item.similarity * 100).toFixed(1)}%</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </main>
  );
}